# Sistema de Control de Vales de Combustible (Logística)
## Servicio SOA: Liquidación Contable y Asociación de Facturas Comerciales

Servicio Web RESTful y aplicación web interactiva para la gestión logística de combustible y liquidación contable (**Asociar Factura con Vales Atendidos**), desarrollado con **Spring Boot**, **Java 17**, **PostgreSQL** y **OpenAPI 3 / Swagger UI** para el curso de **Sistemas Orientados a Servicios (SOA)** - Universidad Nacional de Piura (UNP).

**Módulo SOA:** Liquidación Contable de Vales y Facturas

---

## 📋 Arquitectura y Modelo de Datos (`logistica_vales`)

El sistema gestiona el aprovisionamiento de combustible y el control presupuestal para flotas y maquinarias:

```mermaid
erDiagram
    PROVEEDOR ||--o{ LOGIS_CONTRATO_VALE : suscribe
    PROVEEDOR ||--o{ LOGIS_VALES : despacha
    ZONAL ||--o{ LOCALIDAD : contiene
    LOCALIDAD ||--o{ LOGIS_VALES : ubica
    CENTRO_COSTO ||--o{ LOGIS_VALES : financia
    LOGIS_UNIDAD_MAQUINARIA ||--o{ LOGIS_VALES : consume
    TRABAJADOR ||--o{ LOGIS_VALES : solicita
    LOGIS_CONTRATO_VALE ||--o{ LOGIS_VALES : ampara

    LOGIS_VALES {
        char(10) codigo_vale PK
        char(2) cod_zonal FK
        char(2) cod_localidad FK
        char(11) cod_proveedor FK
        varchar(20) nro_contrato FK
        char(8) cod_trabajador FK
        timestamp fecha_emision
        varchar(20) id_suministro
        numeric cantidad_emitida
        numeric precio
        varchar(20) cod_centrocosto FK
        int codigo_unidad FK
        int estado_vale
        text observacion
        timestamp fecha_consumo
        numeric cantidad_consumida
        numeric precio_real
        numeric importe
        varchar(20) ticket
        boolean estado_comprobante
        int codigo_factura
    }
```

---

## 🔄 Ciclo de Vida del Vale (`estado_vale`)

```mermaid
stateDiagram-v2
    [*] --> 0_Emitido : 1. Registro inicial
    0_Emitido --> 1_Autorizado : 2. Aprobación supervisor
    0_Emitido --> 4_Anulado : Anulación
    1_Autorizado --> 3_Usado_Atendido : 3. Carga de combustible en grifo
    1_Autorizado --> 4_Anulado : Anulación
    3_Usado_Atendido --> Facturado : 4. Asociar Factura Comercial (TU SERVICIO)
    4_Anulado --> [*]
    Facturado --> [*]
```

* **Regla de Negocio Principal:** Solo los vales que están en estado **`3 (Usado/Atendido)`** y con `codigo_factura IS NULL` pueden ser asociados a una factura comercial. Intentar asociar vales emitidos (0), autorizados (1), anulados (4) o ya facturados genera un error `400 Bad Request`.

---

## 🚀 Puesta en Marcha

### 1. Configurar credenciales en `.env`
Verifica que tu archivo `.env` apunte a la base de datos `logistica_vales`:
```env
DB_URL=jdbc:postgresql://localhost:5432/logistica_vales
DB_USERNAME=postgres
DB_PASSWORD=tu_contraseña
SERVER_PORT=8080
```

### 2. Iniciar la aplicación
* **Windows (Directo):** Ejecuta `.\ejecutar.bat`.
* **Desde Terminal:** `mvn spring-boot:run`.

---

## 📖 Documentación Interactiva y Web

* 👉 **Interfaz Web Interactiva:** [http://localhost:8080](http://localhost:8080)
* 👉 **Swagger UI (OpenAPI 3):** [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
* 👉 **OpenAPI 3 JSON Spec:** [http://localhost:8080/api-docs](http://localhost:8080/api-docs)

---

## 🌐 Endpoints del Servicio: Asociar Factura con Vales

| Método | Endpoint | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- |
| **`PUT`** | `/api/vales/asociar-factura` | **Asociar factura comercial a lista de vales (Por lote)** | `200`, `400`, `404` |
| **`PUT`** | `/api/vales/{codigoVale}/factura/{codigoFactura}` | Asociar factura a un único vale individual por ruta | `200`, `400`, `404` |
| **`DELETE`**| `/api/vales/{codigoVale}/factura` | Desasociar factura de un vale (anula liquidación previa) | `200`, `400`, `404` |
| **`GET`** | `/api/vales/pendientes-factura` | Listar vales consumidos (estado 3) sin factura | `200` |
| **`GET`** | `/api/vales/factura/{codigoFactura}` | Listar todos los vales cubiertos por un N° de factura | `200` |
| **`GET`** | `/api/vales` | Listar catálogo general de vales | `200` |
| **`GET`** | `/api/vales/{codigoVale}` | Consultar detalle de un vale por código | `200`, `404` |

---

### Ejemplo de Petición Masiva (`PUT /api/vales/asociar-factura`):

**Body (JSON):**
```json
{
  "codigoFactura": 1054,
  "codigosVales": [
    "2026110003",
    "2026110004"
  ]
}
```

**Respuesta Exitosa (`200 OK`):**
```json
{
  "mensaje": "Factura N° 1054 asociada exitosamente a 2 vale(s) por un monto total de S/. 1072.50",
  "codigoFactura": 1054,
  "cantidadVales": 2,
  "montoTotalFacturado": 1072.50,
  "codigosValesAsociados": [
    "2026110003",
    "2026110004"
  ],
  "vales": [...]
}
```
