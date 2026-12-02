package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.dto.AuthLoginRequest;
import com.servicios.abastecimiento.dto.AuthRegisterRequest;
import com.servicios.abastecimiento.dto.AuthResponse;
import com.servicios.abastecimiento.dto.AuthUserResponse;
import com.servicios.abastecimiento.exception.BusinessRuleException;
import com.servicios.abastecimiento.exception.UnauthorizedException;
import com.servicios.abastecimiento.model.Cargo;
import com.servicios.abastecimiento.model.CentroCosto;
import com.servicios.abastecimiento.model.Persona;
import com.servicios.abastecimiento.model.Trabajador;
import com.servicios.abastecimiento.model.UnidadOrganizativa;
import com.servicios.abastecimiento.model.UsuarioSistema;
import com.servicios.abastecimiento.repository.UsuarioSistemaRepository;
import com.servicios.abastecimiento.security.SecuritySanitizer;

import jakarta.persistence.EntityManager;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AuthService {

    private static final String DEFAULT_CENTRO_COSTO = "90211101";
    private static final String DEFAULT_UNIDAD_ORG = "0800";

    private final UsuarioSistemaRepository usuarioRepository;
    private final EntityManager entityManager;
    private final JwtTokenService jwtTokenService;
    private final AuditoriaService auditoriaService;
    private final BCryptPasswordEncoder passwordEncoder;

    public AuthService(
            UsuarioSistemaRepository usuarioRepository,
            EntityManager entityManager,
            JwtTokenService jwtTokenService,
            AuditoriaService auditoriaService) {
        this.usuarioRepository = usuarioRepository;
        this.entityManager = entityManager;
        this.jwtTokenService = jwtTokenService;
        this.auditoriaService = auditoriaService;
        this.passwordEncoder = new BCryptPasswordEncoder();
    }

    @Transactional
    public AuthResponse login(AuthLoginRequest request) {
        String identificador = request.getIdentificador().trim();

        UsuarioSistema usuario = (identificador.contains("@")
                ? usuarioRepository.findByCorreoIgnoreCase(identificador)
                : usuarioRepository.findByDni(identificador))
                .orElseThrow(() -> new UnauthorizedException("Credenciales incorrectas. Verifica tu DNI/correo y contraseña."));

        if (!Boolean.TRUE.equals(usuario.getActivo())) {
            throw new UnauthorizedException("Esta cuenta se encuentra desactivada.");
        }

        if (!passwordEncoder.matches(request.getPassword(), usuario.getPasswordHash())) {
            throw new UnauthorizedException("Credenciales incorrectas. Verifica tu DNI/correo y contraseña.");
        }

        Trabajador trabajador = entityManager.find(Trabajador.class, usuario.getDni());
        if (trabajador == null || !Boolean.TRUE.equals(trabajador.getCodEstado())) {
            throw new UnauthorizedException("El trabajador asociado se encuentra inactivo.");
        }

        usuario.setUltimoAcceso(LocalDateTime.now());
        usuarioRepository.save(usuario);

        AuthUserResponse userDto = construirUsuarioDto(usuario, trabajador);
        String token = jwtTokenService.generarToken(userDto.getDni(), userDto.getCodCargo(), userDto.getCorreo());

        auditoriaService.registrar(
                userDto.getDni(), userDto.getNombreCompleto(), userDto.getCodCargo(),
                "LOGIN", "USUARIO", userDto.getDni(),
                "Inicio de sesión exitoso (" + userDto.getCorreo() + ")"
        );

        return new AuthResponse("Sesión iniciada correctamente", token, userDto);
    }

    @Transactional
    public AuthResponse register(AuthRegisterRequest request) {
        String dni = request.getDni().trim();
        String correo = request.getCorreo().trim().toLowerCase();
        String codCargo = request.getCodCargo().trim().toUpperCase();

        if (usuarioRepository.existsByDni(dni)) {
            throw new BusinessRuleException("Ya existe una cuenta registrada para el DNI " + dni + ".");
        }
        if (usuarioRepository.existsByCorreoIgnoreCase(correo)) {
            throw new BusinessRuleException("El correo '" + correo + "' ya se encuentra registrado.");
        }

        Cargo cargo = entityManager.find(Cargo.class, codCargo);
        if (cargo == null || !Boolean.TRUE.equals(cargo.getEstado())) {
            throw new BusinessRuleException("El cargo seleccionado ('" + codCargo + "') no es válido.");
        }

        Trabajador trabajador = entityManager.find(Trabajador.class, dni);
        if (trabajador == null) {
            Persona persona = new Persona();
            persona.setNombre(request.getNombre().trim().toUpperCase());
            persona.setApPaterno(request.getApPaterno().trim().toUpperCase());
            persona.setApMaterno(request.getApMaterno() != null ? request.getApMaterno().trim().toUpperCase() : "");
            entityManager.persist(persona);
            entityManager.flush();

            String cc = resolverCentroCosto(request.getCentroCosto());
            String uo = resolverUnidadOrganizativa(request.getCodUniOrganizativa());

            trabajador = new Trabajador();
            trabajador.setDni(dni);
            trabajador.setCodigoPersona(persona.getCodigoPersona());
            trabajador.setCodCargo(cargo.getCodCargo());
            trabajador.setCodEstado(true);
            trabajador.setCentroCosto(cc);
            trabajador.setCodUniOrganizativa(uo);
            entityManager.persist(trabajador);
            entityManager.flush();
        } else {
            if (!Boolean.TRUE.equals(trabajador.getCodEstado())) {
                throw new BusinessRuleException("El trabajador con DNI " + dni + " se encuentra inactivo.");
            }
            trabajador.setCodCargo(cargo.getCodCargo());
            entityManager.merge(trabajador);
        }

        UsuarioSistema nuevoUsuario = new UsuarioSistema();
        nuevoUsuario.setDni(dni);
        nuevoUsuario.setCorreo(correo);
        nuevoUsuario.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        nuevoUsuario.setActivo(true);
        nuevoUsuario.setFechaRegistro(LocalDateTime.now());
        nuevoUsuario.setUltimoAcceso(LocalDateTime.now());
        usuarioRepository.saveAndFlush(nuevoUsuario);

        AuthUserResponse userDto = construirUsuarioDto(nuevoUsuario, trabajador);
        String token = jwtTokenService.generarToken(userDto.getDni(), userDto.getCodCargo(), userDto.getCorreo());

        auditoriaService.registrar(
                userDto.getDni(), userDto.getNombreCompleto(), userDto.getCodCargo(),
                "REGISTRO_USUARIO", "USUARIO", userDto.getDni(),
                "Nueva cuenta creada con cargo " + userDto.getCodCargo()
        );

        return new AuthResponse("Cuenta creada correctamente", token, userDto);
    }

    @Transactional(readOnly = true)
    public AuthUserResponse obtenerPerfilActual(String authorizationHeader) {
        String token = extraerBearer(authorizationHeader);
        JwtTokenService.TokenClaims claims = jwtTokenService.validarToken(token);

        UsuarioSistema usuario = usuarioRepository.findByDni(claims.dni())
                .orElseThrow(() -> new UnauthorizedException("La cuenta asociada a la sesión ya no existe."));

        if (!Boolean.TRUE.equals(usuario.getActivo())) {
            throw new UnauthorizedException("Tu cuenta se encuentra desactivada.");
        }

        Trabajador trabajador = entityManager.find(Trabajador.class, usuario.getDni());
        if (trabajador == null || !Boolean.TRUE.equals(trabajador.getCodEstado())) {
            throw new UnauthorizedException("El trabajador asociado se encuentra inactivo.");
        }

        return construirUsuarioDto(usuario, trabajador);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> obtenerPerfilDetallado(String authorizationHeader) {
        String token = extraerBearer(authorizationHeader);
        JwtTokenService.TokenClaims claims = jwtTokenService.validarToken(token);

        UsuarioSistema usuario = usuarioRepository.findByDni(claims.dni())
                .orElseThrow(() -> new UnauthorizedException("La cuenta asociada a la sesión ya no existe."));
        Trabajador trabajador = entityManager.find(Trabajador.class, usuario.getDni());
        if (trabajador == null) {
            throw new UnauthorizedException("Trabajador no encontrado.");
        }
        Persona persona = entityManager.find(Persona.class, trabajador.getCodigoPersona());
        Cargo cargo = entityManager.find(Cargo.class, trabajador.getCodCargo());

        Map<String, Object> perfil = new LinkedHashMap<>();
        perfil.put("dni", trabajador.getDni());
        perfil.put("nombre", persona != null ? persona.getNombre() : "");
        perfil.put("apPaterno", persona != null ? persona.getApPaterno() : "");
        perfil.put("apMaterno", persona != null && persona.getApMaterno() != null ? persona.getApMaterno() : "");
        perfil.put("nombreCompleto", persona != null ? persona.getNombreCompleto() : trabajador.getDni());
        perfil.put("correo", usuario.getCorreo());
        perfil.put("codCargo", trabajador.getCodCargo());
        perfil.put("nombreCargo", cargo != null ? cargo.getNombre() : trabajador.getCodCargo());
        perfil.put("centroCosto", trabajador.getCentroCosto());
        perfil.put("fechaRegistro", usuario.getFechaRegistro());
        perfil.put("ultimoAcceso", usuario.getUltimoAcceso());
        perfil.put("permisos", obtenerPermisosPorCargo(trabajador.getCodCargo()));
        return perfil;
    }

    @Transactional
    public AuthUserResponse actualizarPerfilPropio(String authorizationHeader, Map<String, String> body) {
        String token = extraerBearer(authorizationHeader);
        JwtTokenService.TokenClaims claims = jwtTokenService.validarToken(token);

        UsuarioSistema usuario = usuarioRepository.findByDni(claims.dni())
                .orElseThrow(() -> new UnauthorizedException("Cuenta no encontrada."));
        Trabajador trabajador = entityManager.find(Trabajador.class, usuario.getDni());
        Persona persona = entityManager.find(Persona.class, trabajador.getCodigoPersona());

        String nombre = SecuritySanitizer.limpiarTexto(body.getOrDefault("nombre", ""), 80).toUpperCase();
        String apPaterno = SecuritySanitizer.limpiarTexto(body.getOrDefault("apPaterno", ""), 60).toUpperCase();
        String apMaterno = SecuritySanitizer.limpiarTexto(body.getOrDefault("apMaterno", ""), 60).toUpperCase();
        String correo = SecuritySanitizer.limpiarTexto(body.getOrDefault("correo", ""), 120).toLowerCase();

        if (nombre.isBlank() || apPaterno.isBlank()) {
            throw new BusinessRuleException("El nombre y el apellido paterno son obligatorios.");
        }
        if (correo.isBlank() || !correo.contains("@")) {
            throw new BusinessRuleException("Ingresa un correo corporativo válido.");
        }
        if (!correo.equalsIgnoreCase(usuario.getCorreo()) && usuarioRepository.existsByCorreoIgnoreCase(correo)) {
            throw new BusinessRuleException("El correo '" + correo + "' ya está en uso por otra cuenta.");
        }

        persona.setNombre(nombre);
        persona.setApPaterno(apPaterno);
        persona.setApMaterno(apMaterno);
        entityManager.merge(persona);

        usuario.setCorreo(correo);
        usuarioRepository.saveAndFlush(usuario);

        AuthUserResponse updated = construirUsuarioDto(usuario, trabajador);
        auditoriaService.registrar(
                updated.getDni(), updated.getNombreCompleto(), updated.getCodCargo(),
                "EDITAR_PERFIL", "USUARIO", updated.getDni(),
                "Actualizó sus datos personales (" + correo + ")"
        );
        return updated;
    }

    @Transactional
    public Map<String, String> cambiarPasswordPropia(String authorizationHeader, Map<String, String> body) {
        String token = extraerBearer(authorizationHeader);
        JwtTokenService.TokenClaims claims = jwtTokenService.validarToken(token);

        UsuarioSistema usuario = usuarioRepository.findByDni(claims.dni())
                .orElseThrow(() -> new UnauthorizedException("Cuenta no encontrada."));

        String actual = body.getOrDefault("passwordActual", "");
        String nueva = body.getOrDefault("passwordNueva", "");

        if (!passwordEncoder.matches(actual, usuario.getPasswordHash())) {
            throw new BusinessRuleException("La contraseña actual ingresada es incorrecta.");
        }
        if (nueva.length() < 6) {
            throw new BusinessRuleException("La nueva contraseña debe tener al menos 6 caracteres.");
        }

        usuario.setPasswordHash(passwordEncoder.encode(nueva));
        usuarioRepository.save(usuario);

        auditoriaService.registrar(
                usuario.getDni(), null, claims.cargo(),
                "CAMBIAR_PASSWORD", "USUARIO", usuario.getDni(),
                "Cambió su contraseña personal desde Mi Perfil"
        );
        return Map.of("mensaje", "Tu contraseña se actualizó correctamente.");
    }

    public static List<String> obtenerPermisosPorCargo(String codCargo) {
        if (codCargo == null) {
            return List.of("panel", "pdf");
        }
        return switch (codCargo.trim().toUpperCase()) {
            case "ADMIN" -> List.of(
                    "panel", "registrar", "autorizar", "atencion",
                    "facturas", "anular", "pdf", "gastos", "antifraude", "admin"
            );
            case "CHOFER" -> List.of("panel", "registrar", "pdf");
            case "JEFE" -> List.of("panel", "autorizar", "anular", "pdf", "gastos", "antifraude");
            case "OPERADOR" -> List.of("panel", "atencion", "pdf");
            case "CONTADOR" -> List.of("panel", "facturas", "pdf", "gastos", "antifraude");
            default -> List.of("panel", "pdf");
        };
    }

    private AuthUserResponse construirUsuarioDto(UsuarioSistema usuario, Trabajador trabajador) {
        Persona persona = entityManager.find(Persona.class, trabajador.getCodigoPersona());
        Cargo cargo = entityManager.find(Cargo.class, trabajador.getCodCargo());

        String nombreCompleto = persona != null ? persona.getNombreCompleto() : "Trabajador " + trabajador.getDni();
        String nombreCargo = cargo != null ? cargo.getNombre() : trabajador.getCodCargo();

        return new AuthUserResponse(
                trabajador.getDni(),
                nombreCompleto,
                usuario.getCorreo(),
                trabajador.getCodCargo(),
                nombreCargo,
                obtenerPermisosPorCargo(trabajador.getCodCargo())
        );
    }

    private String resolverCentroCosto(String solicitado) {
        if (solicitado != null && !solicitado.isBlank()
                && entityManager.find(CentroCosto.class, solicitado.trim()) != null) {
            return solicitado.trim();
        }
        return entityManager.find(CentroCosto.class, DEFAULT_CENTRO_COSTO) != null
                ? DEFAULT_CENTRO_COSTO
                : null;
    }

    private String resolverUnidadOrganizativa(String solicitada) {
        if (solicitada != null && !solicitada.isBlank()
                && entityManager.find(UnidadOrganizativa.class, solicitada.trim()) != null) {
            return solicitada.trim();
        }
        return entityManager.find(UnidadOrganizativa.class, DEFAULT_UNIDAD_ORG) != null
                ? DEFAULT_UNIDAD_ORG
                : null;
    }

    private String extraerBearer(String header) {
        if (header == null || !header.startsWith("Bearer ")) {
            throw new UnauthorizedException("Debes iniciar sesión para acceder a este recurso.");
        }
        return header.substring(7).trim();
    }
}
