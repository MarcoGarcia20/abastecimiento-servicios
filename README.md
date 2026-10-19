# Servicio de Abastecimiento (Rubro: Lácteos)

API REST y aplicación web para la consulta y gestión de artículos de abastecimiento en el rubro de **Lácteos y Derivados**, desarrollada con **Spring Boot**, **Java 25** y **PostgreSQL** para el curso de **Sistemas Orientados a Servicios (SOA)**.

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
3. **`proveedor`**: Empresas proveedoras con su número de RUC (11 dígitos) y Razón Social.
4. **`articulo`**: Artículos individuales con descripción, precio unitario y sus relaciones hacia las 3 tablas anteriores.

---

## 💻 Requisitos y Compatibilidad de Versiones

### 1. Java (JDK)
* **Versión oficial del proyecto:** **Java 25** (o cualquier versión superior como Java 26, 27).
* Verifica en tu terminal con:
  ```bash
  java -version
  ```

> [!IMPORTANT]
> **¿Qué pasa si un integrante tiene Java 21 o Java 17?**
> * Si intentas compilar directamente con Java 21 o 17, Maven mostrará el error:
>   `Fatal error compiling: error: release version 25 not supported`
> * **Solución A (Recomendada):** Instalar el JDK 25 para trabajar todos con el mismo estándar del curso.
> * **Solución B (Inmediata sin instalar nada):** Si no puedes instalar Java 25 en ese momento, abre tu archivo `pom.xml` y cambia temporalmente:
>   ```xml
>   <properties>
>       <java.version>21</java.version> <!-- o 17 -->
>       <maven.compiler.source>21</maven.compiler.source>
>       <maven.compiler.target>21</maven.compiler.target>
>   </properties>
>   ```
>   El código fuente de Java está escrito con estándares compatibles tanto para Java 17, 21 y 25.

### 2. Apache Maven 3.8+
* Verifica en tu terminal con:
  ```bash
  mvn -version
  ```
* Si el comando no se reconoce, agrega la subcarpeta `bin` de tu instalación de Maven a la variable `PATH` del sistema.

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

> **¿Por qué la instrucción `CREATE DATABASE` no está dentro de `schema.sql`?**
> Porque Spring Boot se conecta a una base de datos ya existente especificada en el archivo `.env` (`jdbc:postgresql://localhost:5432/abastecimiento`). En PostgreSQL, una conexión activa no puede ejecutar `CREATE DATABASE` sobre sí misma. Por eso, la creación de la base de datos se realiza previamente en pgAdmin.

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

Elige cualquiera de las siguientes alternativas según tu preferencia:

#### Opción A: Script directo en Windows
Haz doble clic en el archivo **`ejecutar.bat`** (o ejecútalo desde PowerShell/CMD con `.\ejecutar.bat`). El script detectará automáticamente Java 25 y Maven en tu máquina.

#### Opción B: Desde la terminal
Abre la terminal en la carpeta del proyecto y ejecuta:
```bash
mvn spring-boot:run
```

#### Opción C: Desde Visual Studio Code / IntelliJ IDEA
1. Abre la carpeta del proyecto en tu editor.
2. Navega a `src/main/java/com/servicios/abastecimiento/AbastecimientoApplication.java`.
3. Haz clic en el botón **Run** / **Iniciar** que aparece sobre el método `main`.

---

## 🌐 Pruebas del Servicio

Una vez que en la consola aparezca el mensaje `Started AbastecimientoApplication`:

### 1. Interfaz Web (Navegador)
Abre tu navegador web en:
👉 **http://localhost:8080**

Podrás interactuar visualmente con el catálogo, realizar búsquedas de lácteos en tiempo real y filtrar por categorías.

---

### 2. Pruebas de API REST (Postman)

Todos los servicios responden en formato estándar **JSON** (`application/json`):

| Operación | Método | URL | Descripción |
| :--- | :--- | :--- | :--- |
| **Listar todos** | `GET` | `http://localhost:8080/api/articulos` | Devuelve el catálogo completo con categorías, unidades y proveedores. |
| **Artículo mayor costo** | `GET` | `http://localhost:8080/api/articulos/mayor-precio` | Devuelve el artículo con el precio o costo unitario más alto. |
| **Consultar por ID** | `GET` | `http://localhost:8080/api/articulos/1` | Devuelve el artículo con ID 1. (Si no existe, devuelve `404 Not Found`). |
| **Búsqueda por texto** | `GET` | `http://localhost:8080/api/articulos/buscar?termino=leche` | Busca artículos cuya descripción contenga la palabra clave. |
| **Filtrar por categoría** | `GET` | `http://localhost:8080/api/articulos/tipo/2` | Filtra por tipo de artículo (ej. 2 = Quesos). |
| **Filtrar por proveedor** | `GET` | `http://localhost:8080/api/articulos/proveedor/1` | Filtra los artículos provistos por el proveedor 1. |
| **Listar tipos** | `GET` | `http://localhost:8080/api/tipos` | Lista todas las categorías registradas. |
| **Listar unidades** | `GET` | `http://localhost:8080/api/unidades` | Lista todas las unidades de medida. |
| **Listar proveedores** | `GET` | `http://localhost:8080/api/proveedores` | Lista todos los proveedores con su respectivo RUC. |

---

### Ejemplo de Respuesta JSON (`GET /api/articulos/1`)

```json
{
  "idArticulo": 1,
  "descripcion": "Leche Entera Pasteurizada 1L",
  "precio": 4.50,
  "tipoArticulo": {
    "idTipoArticulo": 1,
    "descripcion": "Leches y Bebidas Lácteas"
  },
  "unidadMedida": {
    "idUnidadMedida": 1,
    "descripcion": "Litro (L)"
  },
  "proveedor": {
    "idProveedor": 1,
    "ruc": "20100010001",
    "nombre": "Distribuidora Láctea del Norte S.A.C."
  }
}
```

---

## 📁 Estructura del Código Fuente

El proyecto implementa la arquitectura en capas recomendada para servicios REST en Spring Boot:

```text
abastecimiento-servicios/
├── database_setup.sql                # Script SQL completo para pgAdmin
├── ejecutar.bat                      # Lanzador portable para Windows
├── pom.xml                           # Descriptor de dependencias Maven (Java 25)
├── README.md                         # Documentación del proyecto
├── src/
│   ├── main/
│   │   ├── java/com/servicios/abastecimiento/
│   │   │   ├── AbastecimientoApplication.java    # Entrada principal del microservicio
│   │   │   ├── config/
│   │   │   │   └── AbastecimientoDataInitializer # Precarga de catálogo inicial
│   │   │   ├── controller/
│   │   │   │   └── ArticuloController            # Endpoints REST (capa de exposición)
│   │   │   ├── model/                            # Entidades JPA mapeadas a PostgreSQL
│   │   │   │   ├── Articulo.java
│   │   │   │   ├── TipoArticulo.java
│   │   │   │   ├── UnidadMedida.java
│   │   │   │   └── Proveedor.java
│   │   │   ├── repository/                       # Interfaces Spring Data JPA
│   │   │   │   ├── ArticuloRepository.java
│   │   │   │   ├── TipoArticuloRepository.java
│   │   │   │   ├── UnidadMedidaRepository.java
│   │   │   │   └── ProveedorRepository.java
│   │   │   └── service/                          # Lógica de negocio y filtrados
│   │   │       └── ArticuloService.java
│   │   └── resources/
│   │       ├── static/
│   │       │   └── index.html                    # Frontend cliente para consultas
│   │       ├── application.properties            # Propiedades de Spring y datasource
│   │       └── schema.sql                        # Definición DDL y datos iniciales
```
