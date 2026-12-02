package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.exception.BusinessRuleException;
import com.servicios.abastecimiento.exception.ResourceNotFoundException;
import com.servicios.abastecimiento.model.AuditoriaSistema;
import com.servicios.abastecimiento.model.Cargo;
import com.servicios.abastecimiento.model.CentroCosto;
import com.servicios.abastecimiento.model.LogisUnidadMaquinaria;
import com.servicios.abastecimiento.model.Persona;
import com.servicios.abastecimiento.model.Proveedor;
import com.servicios.abastecimiento.model.Trabajador;
import com.servicios.abastecimiento.model.UsuarioSistema;
import com.servicios.abastecimiento.repository.UsuarioSistemaRepository;
import com.servicios.abastecimiento.security.SecuritySanitizer;

import jakarta.persistence.EntityManager;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Service
public class AdminService {

    private final UsuarioSistemaRepository usuarioRepository;
    private final EntityManager entityManager;
    private final JdbcTemplate jdbcTemplate;
    private final AuditoriaService auditoriaService;
    private final BCryptPasswordEncoder passwordEncoder;

    public AdminService(
            UsuarioSistemaRepository usuarioRepository,
            EntityManager entityManager,
            JdbcTemplate jdbcTemplate,
            AuditoriaService auditoriaService) {
        this.usuarioRepository = usuarioRepository;
        this.entityManager = entityManager;
        this.jdbcTemplate = jdbcTemplate;
        this.auditoriaService = auditoriaService;
        this.passwordEncoder = new BCryptPasswordEncoder();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listarUsuarios() {
        return jdbcTemplate.queryForList("""
                SELECT u.id_usuario,
                       u.dni,
                       u.correo,
                       u.activo,
                       u.fecha_registro,
                       u.ultimo_acceso,
                       TRIM(t.cod_cargo) AS cod_cargo,
                       TRIM(COALESCE(t.centro_costo, '')) AS centro_costo,
                       c.nombre AS nombre_cargo,
                       COALESCE(p.nombre, '') AS nombre,
                       COALESCE(p.ap_paterno, '') AS ap_paterno,
                       COALESCE(p.ap_materno, '') AS ap_materno,
                       TRIM(COALESCE(p.nombre,'') || ' ' || COALESCE(p.ap_paterno,'') || ' ' || COALESCE(p.ap_materno,'')) AS nombre_completo
                FROM usuario_sistema u
                JOIN trabajador t ON t.dni = u.dni
                JOIN persona p ON p.codigo_persona = t.codigo_persona
                JOIN cargo c ON c.cod_cargo = t.cod_cargo
                ORDER BY CASE TRIM(t.cod_cargo)
                    WHEN 'ADMIN' THEN 1
                    WHEN 'JEFE' THEN 2
                    WHEN 'CONTADOR' THEN 3
                    WHEN 'OPERADOR' THEN 4
                    ELSE 5
                END, u.id_usuario
                """);
    }

    @Transactional
    public Map<String, Object> actualizarUsuario(String dni, Map<String, String> body, String actorDni) {
        String cleanDni = dni == null ? "" : dni.trim();
        UsuarioSistema usuario = usuarioRepository.findByDni(cleanDni)
                .orElseThrow(() -> new ResourceNotFoundException("No existe cuenta para el DNI " + cleanDni));
        Trabajador trabajador = entityManager.find(Trabajador.class, cleanDni);
        Persona persona = entityManager.find(Persona.class, trabajador.getCodigoPersona());

        String nombre = str(body.get("nombre")).toUpperCase();
        String apPaterno = str(body.get("apPaterno")).toUpperCase();
        String apMaterno = str(body.get("apMaterno")).toUpperCase();
        String correo = str(body.get("correo")).toLowerCase();
        String codCargo = str(body.get("codCargo")).toUpperCase();
        String centroCosto = str(body.get("centroCosto"));

        if (nombre.isBlank() || apPaterno.isBlank()) {
            throw new BusinessRuleException("Nombres y apellido paterno son obligatorios.");
        }
        if (correo.isBlank() || !correo.contains("@")) {
            throw new BusinessRuleException("Debe ingresar un correo válido.");
        }
        if (!correo.equalsIgnoreCase(usuario.getCorreo()) && usuarioRepository.existsByCorreoIgnoreCase(correo)) {
            throw new BusinessRuleException("El correo '" + correo + "' ya pertenece a otro usuario.");
        }

        persona.setNombre(nombre);
        persona.setApPaterno(apPaterno);
        persona.setApMaterno(apMaterno);
        entityManager.merge(persona);

        if (!codCargo.isBlank()) {
            Cargo cargo = entityManager.find(Cargo.class, codCargo);
            if (cargo == null) {
                throw new BusinessRuleException("Cargo no válido: " + codCargo);
            }
            trabajador.setCodCargo(cargo.getCodCargo());
        }
        if (!centroCosto.isBlank() && entityManager.find(CentroCosto.class, centroCosto) != null) {
            trabajador.setCentroCosto(centroCosto);
        }
        entityManager.merge(trabajador);

        usuario.setCorreo(correo);
        usuarioRepository.saveAndFlush(usuario);

        auditoriaService.registrar(
                actorDni, null, "ADMIN", "EDITAR_USUARIO", "USUARIO", cleanDni,
                "Datos actualizados para " + persona.getNombreCompleto() + " (" + correo + ", rol " + trabajador.getCodCargo() + ")"
        );
        return Map.of("mensaje", "Datos del usuario actualizados correctamente", "dni", cleanDni);
    }

    @Transactional
    public Map<String, Object> cambiarRolUsuario(String dni, String nuevoCargo, String actorDni) {
        String cleanDni = dni == null ? "" : dni.trim();
        String cargoCode = nuevoCargo == null ? "" : nuevoCargo.trim().toUpperCase();

        Trabajador trabajador = entityManager.find(Trabajador.class, cleanDni);
        if (trabajador == null) {
            throw new ResourceNotFoundException("No existe trabajador con DNI " + cleanDni);
        }
        Cargo cargo = entityManager.find(Cargo.class, cargoCode);
        if (cargo == null) {
            throw new BusinessRuleException("El cargo '" + cargoCode + "' no existe.");
        }

        String anterior = trabajador.getCodCargo();
        trabajador.setCodCargo(cargo.getCodCargo());
        entityManager.merge(trabajador);

        auditoriaService.registrar(
                actorDni, null, "ADMIN", "CAMBIAR_ROL", "USUARIO", cleanDni,
                "Rol actualizado de " + anterior + " a " + cargo.getCodCargo() + " para DNI " + cleanDni
        );

        return Map.of("mensaje", "Rol actualizado a " + cargo.getNombre(), "dni", cleanDni, "codCargo", cargo.getCodCargo());
    }

    @Transactional
    public Map<String, Object> cambiarEstadoUsuario(String dni, boolean activo, String actorDni) {
        String cleanDni = dni == null ? "" : dni.trim();
        UsuarioSistema usuario = usuarioRepository.findByDni(cleanDni)
                .orElseThrow(() -> new ResourceNotFoundException("No existe cuenta para el DNI " + cleanDni));

        usuario.setActivo(activo);
        usuarioRepository.save(usuario);

        auditoriaService.registrar(
                actorDni, null, "ADMIN", activo ? "ACTIVAR_USUARIO" : "DESACTIVAR_USUARIO",
                "USUARIO", cleanDni,
                (activo ? "Cuenta reactivada" : "Cuenta suspendida") + " (" + usuario.getCorreo() + ")"
        );

        return Map.of("mensaje", activo ? "Cuenta activada" : "Cuenta desactivada", "dni", cleanDni, "activo", activo);
    }

    @Transactional
    public Map<String, Object> restablecerPassword(String dni, String nuevaPassword, String actorDni) {
        String cleanDni = dni == null ? "" : dni.trim();
        if (nuevaPassword == null || nuevaPassword.length() < 6) {
            throw new BusinessRuleException("La nueva contraseña debe tener al menos 6 caracteres.");
        }
        UsuarioSistema usuario = usuarioRepository.findByDni(cleanDni)
                .orElseThrow(() -> new ResourceNotFoundException("No existe cuenta para el DNI " + cleanDni));

        usuario.setPasswordHash(passwordEncoder.encode(nuevaPassword));
        usuarioRepository.save(usuario);

        auditoriaService.registrar(
                actorDni, null, "ADMIN", "RESET_PASSWORD", "USUARIO", cleanDni,
                "Contraseña restablecida por Administrador para DNI " + cleanDni
        );

        return Map.of("mensaje", "Contraseña actualizada correctamente", "dni", cleanDni);
    }

    @Transactional
    public Proveedor guardarProveedor(Map<String, Object> body, String actorDni) {
        String ruc = str(body.get("codProveedor"));
        String razon = str(body.get("razonSocial")).toUpperCase();
        if (!ruc.matches("\\d{11}")) {
            throw new BusinessRuleException("El RUC del grifo debe tener exactamente 11 dígitos.");
        }
        if (razon.isBlank()) {
            throw new BusinessRuleException("La razón social del grifo es obligatoria.");
        }

        Proveedor p = entityManager.find(Proveedor.class, ruc);
        boolean nuevo = (p == null);
        if (nuevo) {
            p = new Proveedor();
            p.setCodProveedor(ruc);
        }
        p.setRazonSocial(razon);
        p.setDireccion(str(body.get("direccion")));
        p.setCodZonal(str(body.get("codZonal")).isBlank() ? "01" : str(body.get("codZonal")));
        p.setCodLocalidad(str(body.get("codLocalidad")).isBlank() ? "02" : str(body.get("codLocalidad")));
        if (body.get("latitud") != null && !body.get("latitud").toString().isBlank()) {
            p.setLatitud(new BigDecimal(body.get("latitud").toString()));
        }
        if (body.get("longitud") != null && !body.get("longitud").toString().isBlank()) {
            p.setLongitud(new BigDecimal(body.get("longitud").toString()));
        }

        if (nuevo) entityManager.persist(p);
        else entityManager.merge(p);
        entityManager.flush();

        auditoriaService.registrar(
                actorDni, null, "ADMIN", nuevo ? "CREAR_GRIFO" : "ACTUALIZAR_GRIFO",
                "PROVEEDOR", ruc,
                (nuevo ? "Nuevo grifo registrado: " : "Grifo actualizado: ") + razon
        );

        return p;
    }

    @Transactional
    public LogisUnidadMaquinaria crearUnidadMovil(Map<String, Object> body, String actorDni) {
        String descripcion = str(body.get("descripcion")).toUpperCase();
        String tipo = str(body.get("tipoVehiculo")).toUpperCase();
        String placa = str(body.get("placa")).toUpperCase();

        if (descripcion.isBlank() || placa.isBlank()) {
            throw new BusinessRuleException("La descripción y la placa del vehículo son obligatorias.");
        }

        LogisUnidadMaquinaria u = new LogisUnidadMaquinaria();
        u.setDescripcion(descripcion);
        u.setTipoVehiculo(tipo.isBlank() ? "VEHICULO" : tipo);
        u.setPlaca(placa);
        entityManager.persist(u);
        entityManager.flush();

        auditoriaService.registrar(
                actorDni, null, "ADMIN", "CREAR_UNIDAD", "UNIDAD", String.valueOf(u.getCodigo()),
                "Nueva unidad móvil registrada: " + placa + " · " + descripcion
        );

        return u;
    }

    @Transactional
    public CentroCosto actualizarPresupuesto(String codCentroCosto, BigDecimal monto, String actorDni) {
        if (monto == null || monto.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("El presupuesto mensual debe ser mayor que cero.");
        }
        CentroCosto cc = entityManager.find(CentroCosto.class, codCentroCosto.trim());
        if (cc == null) {
            throw new ResourceNotFoundException("No existe centro de costo " + codCentroCosto);
        }
        cc.setPresupuestoMensual(monto);
        entityManager.merge(cc);

        auditoriaService.registrar(
                actorDni, null, "ADMIN", "ACTUALIZAR_PRESUPUESTO", "CENTRO_COSTO", cc.getCodCentroCosto(),
                "Presupuesto mensual ajustado a S/ " + monto + " para " + cc.getDescripcion()
        );
        return cc;
    }

    @Transactional(readOnly = true)
    public List<AuditoriaSistema> listarAuditoria() {
        return auditoriaService.listarRecientes();
    }

    private String str(Object o) {
        if (o == null) {
            return "";
        }
        String clean = SecuritySanitizer.limpiarTexto(o.toString(), 250);
        return clean == null ? "" : clean;
    }
}
