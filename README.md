# Servicio de Abastecimiento (Rubro: Lácteos)

API RESTful y aplicación web interactiva para la consulta y gestión integral (**CRUD**) de insumos y artículos de abastecimiento en el rubro de **Lácteos y Derivados**, desarrollada con **Spring Boot**, **Java 17/25** y **PostgreSQL** para el curso de **Sistemas Orientados a Servicios (SOA)** - Universidad Nacional de Piura (UNP).

---

## 📋 Arquitectura y Modelo de Datos

El sistema gestiona el aprovisionamiento de productos lácteos mediante 4 entidades relacionales en la base de datos `abastecimiento`:

```mermaid
erDiagram
    TIPO_ARTICULO ||--o{ ARTICULO : clasifica
    UNIDAD_MEDIDA ||--o{ ARTICULO : mide
    PROVEEDOR ||--o{ ARTICULO : suministra

    TIPO_ARTICULO {
        int id_tipo_articulo PK
        string descripcion
    }

    UNIDAD_MEDIDA {
        int id_unidad_medida PK
        string descripcion
    }

    PROVEEDOR {
        int id_proveedor PK
        string ruc UK
        string nombre
    }

    ARTICULO {
        int id_articulo PK
        string descripcion
        numeric precio
        int id_tipo_articulo FK
        int id_unidad_medida FK
        int id_proveedor FK
    }
```

### Tablas del Sistema:
1. **`tipo_articulo`**: Categorías del rubro (*Leches y Bebidas Lácteas*, *Quesos Madurados y Frescos*, *Yogures y Probióticos*, *Mantequillas y Cremas*).
2. **`unidad_medida`**: Unidades de despacho (*Litro (L)*, *Mililitro (ml)*, *Kilogramo (kg)*, *Gramo (g)*, *Unidad (und)*).
3. **`proveedor`**: Empresas proveedoras con su número de RUC (11 dígitos numéricos obligatorios) y Razón Social.
4. **`articulo`**: Artículos individuales con descripción, precio unitario y sus relaciones hacia las 3 tablas maestras anteriores.

---

## 💻 Requisitos y Compatibilidad de Versiones

### 1. Java (JDK)
* **Versión del proyecto:** Configurado en **Java 17 (LTS)** en `pom.xml`, con total compatibilidad hacia Java 19, 21 y 25.
* Verifica en tu terminal con:
  ```bash
  java -version
  ```

### 2. Apache Maven 3.8+
* Verifica en tu terminal con:
  ```bash
  mvn -version
  ```
* Si usas Windows, el script `ejecutar.bat` detecta automáticamente Maven tanto en el `PATH` como en instalaciones locales de NetBeans.

### 3. PostgreSQL (v14 o superior)
* En ejecución local en el puerto `5432`.

---

## 🗄️ Base de Datos en PostgreSQL

Tienes **dos alternativas** para inicializar la base de datos:

### Alternativa 1 (Automática por Spring Boot):
1. Entra a **pgAdmin** o `psql` y crea únicamente la base de datos:
   ```sql
   CREATE DATABASE abastecimiento;
   ```
2. Al iniciar la aplicación, Spring Boot leerá el archivo `src/main/resources/schema.sql`, creando automáticamente todas las tablas e insertando los datos iniciales de lácteos si aún no existen.

### Alternativa 2 (Manual desde pgAdmin con script completo):
En la raíz de este proyecto tienes el archivo **`database_setup.sql`**, el cual contiene el script SQL completo y ordenado paso a paso (creación de base de datos, creación de tablas con claves foráneas, datos de prueba y ajuste de secuencias seriales). Puedes abrirlo directamente en la herramienta de consultas (*Query Tool*) de pgAdmin y ejecutarlo con `F5`.

---

## 🚀 Guía de Instalación y Puesta en Marcha

### Paso 1: Configurar las credenciales locales
En la carpeta raíz del proyecto encontrarás el archivo `.env.example`.
1. Crea una copia y nómbrala **`.env`** (o edita el `.env` existente).
2. Coloca la contraseña de tu usuario `postgres`:

```env
DB_URL=jdbc:postgresql://localhost:5432/abastecimiento
DB_USERNAME=postgres
DB_PASSWORD=tu_contraseña_aqui
SERVER_PORT=8080
```

---

### Paso 2: Ejecutar la aplicación

#### Opción A: Script directo en Windows
Haz doble clic en el archivo **`ejecutar.bat`** (o ejecútalo desde PowerShell/CMD con `.\ejecutar.bat`).

#### Opción B: Desde la terminal
Abre la terminal en la carpeta del proyecto y ejecuta:
```bash
mvn spring-boot:run
```

---

## 📖 Documentación Interactiva OpenAPI / Swagger UI

El proyecto cuenta con documentación viva generada mediante `springdoc-openapi`:

* 👉 **Swagger UI (Interfaz Gráfica):** [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
* 👉 **OpenAPI 3 JSON Spec:** [http://localhost:8080/api-docs](http://localhost:8080/api-docs)

---

## 🌐 Endpoints de la API RESTful

Todos los servicios responden en formato estándar **JSON** (`application/json`).

### 1. Entidad: Artículos (`/api/articulos`)

| Método | Endpoint | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/articulos` | Listar catálogo completo de artículos | `200` |
| `GET` | `/api/articulos/mayor-precio` | Obtener el artículo de mayor valor unitario | `200`, `404` |
| `GET` | `/api/articulos/{id}` | Consultar artículo individual por ID | `200`, `404` |
| `GET` | `/api/articulos/buscar?termino=leche` | Búsqueda por texto (insensible a mayúsculas) | `200` |
| `GET` | `/api/articulos/tipo/{idTipo}` | Filtrar artículos por categoría | `200` |
| `GET` | `/api/articulos/proveedor/{idProveedor}` | Filtrar artículos por proveedor | `200` |
| `POST` | `/api/articulos` | Registrar un nuevo artículo con validaciones | `201`, `400`, `404` |
| `PUT` | `/api/articulos/{id}` | Actualizar un artículo existente por ID | `200`, `400`, `404` |
| `DELETE` | `/api/articulos/{id}` | Eliminar físicamente un artículo por ID | `204`, `404` |

#### Ejemplo de Cuerpo JSON para Crear / Actualizar Artículo (`POST` / `PUT`):
```json
{
  "descripcion": "Queso Parmesano Rallado 150g",
  "precio": 12.80,
  "tipoArticulo": { "idTipoArticulo": 2 },
  "unidadMedida": { "idUnidadMedida": 4 },
  "proveedor": { "idProveedor": 1 }
}
```

---

### 2. Entidad: Tipos de Artículo (`/api/tipos`)

| Método | Endpoint | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/tipos` | Listar todas las categorías de productos | `200` |
| `GET` | `/api/tipos/{id}` | Consultar categoría por ID | `200`, `404` |
| `POST` | `/api/tipos` | Registrar una nueva categoría | `201`, `400` |
| `PUT` | `/api/tipos/{id}` | Actualizar una categoría existente | `200`, `400`, `404` |
| `DELETE` | `/api/tipos/{id}` | Eliminar categoría (con control referencial) | `204`, `404`, `409` |

---

### 3. Entidad: Unidades de Medida (`/api/unidades`)

| Método | Endpoint | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/unidades` | Listar todas las unidades de medida | `200` |
| `GET` | `/api/unidades/{id}` | Consultar unidad de medida por ID | `200`, `404` |
| `POST` | `/api/unidades` | Registrar una nueva unidad de medida | `201`, `400` |
| `PUT` | `/api/unidades/{id}` | Actualizar unidad de medida existente | `200`, `400`, `404` |
| `DELETE` | `/api/unidades/{id}` | Eliminar unidad de medida (con control referencial) | `204`, `404`, `409` |

---

### 4. Entidad: Proveedores (`/api/proveedores`)

| Método | Endpoint | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/proveedores` | Listar todas las empresas proveedoras | `200` |
| `GET` | `/api/proveedores/{id}` | Consultar proveedor por ID | `200`, `404` |
| `GET` | `/api/proveedores/ruc/{ruc}` | Consultar proveedor por número de RUC (11 dígitos) | `200`, `404` |
| `POST` | `/api/proveedores` | Registrar un nuevo proveedor con validación de RUC | `201`, `400`, `409` |
| `PUT` | `/api/proveedores/{id}` | Actualizar datos o razón social del proveedor | `200`, `400`, `404`, `409` |
| `DELETE` | `/api/proveedores/{id}` | Eliminar proveedor (con control referencial) | `204`, `404`, `409` |

#### Ejemplo de Cuerpo JSON para Proveedor (`POST` / `PUT`):
```json
{
  "ruc": "20555888991",
  "nombre": "Agroindustrias Lácteas del Valle S.A.C."
}
```

---

## 🛡️ Validaciones y Manejador Global de Errores

El proyecto implementa un manejador centralizado con `@RestControllerAdvice` ([`GlobalExceptionHandler`](file:///src/main/java/com/servicios/abastecimiento/exception/GlobalExceptionHandler.java)), garantizando respuestas de error uniformes en formato JSON:

### Reglas de Validación Aplicadas:
* **`Articulo`**: 
  * `descripcion`: Obligatoria (`@NotBlank`), máximo 150 caracteres (`@Size`).
  * `precio`: Obligatorio (`@NotNull`), mayor a cero (`@Positive`).
  * Relaciones (`tipoArticulo`, `unidadMedida`, `proveedor`): Obligatorias (`@NotNull`).
* **`Proveedor`**: 
  * `ruc`: Exactamente 11 dígitos numéricos (`@Pattern(regexp = "^\\d{11}$")`), único en base de datos.
  * `nombre`: Obligatorio (`@NotBlank`), máximo 150 caracteres.
* **`TipoArticulo`** y **`UnidadMedida`**: 
  * `descripcion`: Obligatoria (`@NotBlank`).

### Formato Estándar de Error (`400 Bad Request`):
```json
{
  "timestamp": "2026-10-19 13:20:00",
  "status": 400,
  "error": "Bad Request",
  "mensaje": "Error en las validaciones de los datos enviados",
  "ruta": "/api/articulos",
  "erroresValidacion": {
    "descripcion": "La descripción es obligatoria y no puede estar vacía",
    "precio": "El precio debe ser un valor positivo mayor a cero"
  }
}
```

---

## 📁 Estructura del Código Fuente

```text
abastecimiento-servicios/
├── database_setup.sql                # Script SQL completo para pgAdmin
├── ejecutar.bat                      # Lanzador portable para Windows
├── pom.xml                           # Descriptor de dependencias Maven (Java 17/25)
├── README.md                         # Documentación integral del proyecto
├── src/
│   ├── main/
│   │   ├── java/com/servicios/abastecimiento/
│   │   │   ├── AbastecimientoApplication.java    # Entrada principal del microservicio
│   │   │   ├── config/
│   │   │   │   ├── AbastecimientoDataInitializer # Precarga de catálogo inicial
│   │   │   │   └── OpenApiConfig.java            # Configuración Swagger / OpenAPI 3
│   │   │   ├── controller/                       # Controladores REST con documentación OpenAPI
│   │   │   │   ├── ArticuloController.java
│   │   │   │   ├── TipoArticuloController.java
│   │   │   │   ├── UnidadMedidaController.java
│   │   │   │   └── ProveedorController.java
│   │   │   ├── exception/                        # Manejador Global de Errores y DTOs
│   │   │   │   ├── ErrorResponse.java
│   │   │   │   ├── GlobalExceptionHandler.java
│   │   │   │   └── ResourceNotFoundException.java
│   │   │   ├── model/                            # Entidades JPA con Bean Validation
│   │   │   │   ├── Articulo.java
│   │   │   │   ├── TipoArticulo.java
│   │   │   │   ├── UnidadMedida.java
│   │   │   │   └── Proveedor.java
│   │   │   ├── repository/                       # Interfaces Spring Data JPA
│   │   │   │   ├── ArticuloRepository.java
│   │   │   │   ├── TipoArticuloRepository.java
│   │   │   │   ├── UnidadMedidaRepository.java
│   │   │   │   └── ProveedorRepository.java
│   │   │   └── service/                          # Lógica de negocio y reglas de validación
│   │   │       ├── ArticuloService.java
│   │   │       ├── TipoArticuloService.java
│   │   │       ├── UnidadMedidaService.java
│   │   │       └── ProveedorService.java
│   │   └── resources/
│   │       ├── static/
│   │       │   └── index.html                    # Frontend cliente SPA con acceso a Swagger
│   │       ├── application.properties            # Propiedades de Spring y datasource
│   │       └── schema.sql                        # Definición DDL y datos iniciales
```
