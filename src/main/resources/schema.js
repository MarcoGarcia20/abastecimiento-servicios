// ==========================================================
// Script de Inicialización y Esquema para MongoDB
// Base de Datos: abastecimiento
// Rubro: Lácteos
// Equivalente a schema.sql en bases de datos relacionales
// ==========================================================

const dbName = "abastecimiento";
db = db.getSiblingDB(dbName);

print(`Inicializando colecciones y validadores para la base de datos: ${dbName}`);

// ----------------------------------------------------------
// 1. Colección: tipo_articulo (con validación de esquema JSON)
// ----------------------------------------------------------
if (!db.getCollectionNames().includes("tipo_articulo")) {
    db.createCollection("tipo_articulo", {
        validator: {
            $jsonSchema: {
                bsonType: "object",
                required: ["_id", "descripcion"],
                properties: {
                    _id: {
                        bsonType: "int",
                        description: "Identificador numérico único del tipo de artículo"
                    },
                    descripcion: {
                        bsonType: "string",
                        description: "Nombre o descripción de la categoría"
                    }
                }
            }
        }
    });
}

// ----------------------------------------------------------
// 2. Colección: unidad_medida
// ----------------------------------------------------------
if (!db.getCollectionNames().includes("unidad_medida")) {
    db.createCollection("unidad_medida", {
        validator: {
            $jsonSchema: {
                bsonType: "object",
                required: ["_id", "descripcion"],
                properties: {
                    _id: {
                        bsonType: "int",
                        description: "Identificador numérico único de la unidad de medida"
                    },
                    descripcion: {
                        bsonType: "string",
                        description: "Nombre y símbolo de la unidad de medida"
                    }
                }
            }
        }
    });
}

// ----------------------------------------------------------
// 3. Colección: proveedor
// ----------------------------------------------------------
if (!db.getCollectionNames().includes("proveedor")) {
    db.createCollection("proveedor", {
        validator: {
            $jsonSchema: {
                bsonType: "object",
                required: ["_id", "ruc", "nombre"],
                properties: {
                    _id: {
                        bsonType: "int",
                        description: "Identificador numérico único del proveedor"
                    },
                    ruc: {
                        bsonType: "string",
                        pattern: "^[0-9]{11}$",
                        description: "RUC de 11 dígitos numéricos"
                    },
                    nombre: {
                        bsonType: "string",
                        description: "Razón social o nombre del proveedor"
                    }
                }
            }
        }
    });
    // Índice único para RUC
    db.proveedor.createIndex({ "ruc": 1 }, { unique: true });
}

// ----------------------------------------------------------
// 4. Colección: articulo
// ----------------------------------------------------------
if (!db.getCollectionNames().includes("articulo")) {
    db.createCollection("articulo", {
        validator: {
            $jsonSchema: {
                bsonType: "object",
                required: ["_id", "descripcion", "precio", "id_tipo_articulo", "id_unidad_medida", "id_proveedor"],
                properties: {
                    _id: {
                        bsonType: "int",
                        description: "Identificador numérico único del artículo"
                    },
                    descripcion: {
                        bsonType: "string",
                        description: "Descripción detallada del artículo"
                    },
                    precio: {
                        bsonType: ["double", "decimal", "int"],
                        minimum: 0,
                        description: "Precio unitario del artículo"
                    },
                    id_tipo_articulo: {
                        bsonType: "int",
                        description: "Referencia al tipo de artículo"
                    },
                    id_unidad_medida: {
                        bsonType: "int",
                        description: "Referencia a la unidad de medida"
                    },
                    id_proveedor: {
                        bsonType: "int",
                        description: "Referencia al proveedor"
                    }
                }
            }
        }
    });
    // Índices para consultas y filtros frecuentes
    db.articulo.createIndex({ "id_tipo_articulo": 1 });
    db.articulo.createIndex({ "id_proveedor": 1 });
    db.articulo.createIndex({ "descripcion": "text" });
}

// ----------------------------------------------------------
// 5. Inserción de Datos Iniciales (Rubro Lácteos)
// ----------------------------------------------------------

// Tipos de Artículo
const tipos = [
    { _id: NumberInt(1), descripcion: "Leches y Bebidas Lácteas" },
    { _id: NumberInt(2), descripcion: "Quesos Madurados y Frescos" },
    { _id: NumberInt(3), descripcion: "Yogures y Probióticos" },
    { _id: NumberInt(4), descripcion: "Mantequillas y Cremas" }
];
tipos.forEach(t => {
    db.tipo_articulo.updateOne({ _id: t._id }, { $setOnInsert: t }, { upsert: true });
});

// Unidades de Medida
const unidades = [
    { _id: NumberInt(1), descripcion: "Litro (L)" },
    { _id: NumberInt(2), descripcion: "Mililitro (ml)" },
    { _id: NumberInt(3), descripcion: "Kilogramo (kg)" },
    { _id: NumberInt(4), descripcion: "Gramo (g)" },
    { _id: NumberInt(5), descripcion: "Unidad (und)" }
];
unidades.forEach(u => {
    db.unidad_medida.updateOne({ _id: u._id }, { $setOnInsert: u }, { upsert: true });
});

// Proveedores
const proveedores = [
    { _id: NumberInt(1), ruc: "20100010001", nombre: "Distribuidora Láctea del Norte S.A.C." },
    { _id: NumberInt(2), ruc: "20200020002", nombre: "Lácteos y Derivados San Antonio E.I.R.L." },
    { _id: NumberInt(3), ruc: "20300030003", nombre: "Agroindustrias Ganaderas del Sur S.A." }
];
proveedores.forEach(p => {
    db.proveedor.updateOne({ _id: p._id }, { $setOnInsert: p }, { upsert: true });
});

// Artículos (Lácteos)
const articulos = [
    { _id: NumberInt(1), descripcion: "Leche Entera Pasteurizada 1L", precio: 4.50, id_tipo_articulo: NumberInt(1), id_unidad_medida: NumberInt(1), id_proveedor: NumberInt(1) },
    { _id: NumberInt(2), descripcion: "Leche Evaporada 400g", precio: 3.80, id_tipo_articulo: NumberInt(1), id_unidad_medida: NumberInt(4), id_proveedor: NumberInt(1) },
    { _id: NumberInt(3), descripcion: "Queso Fresco Pasteurizado 1kg", precio: 22.00, id_tipo_articulo: NumberInt(2), id_unidad_medida: NumberInt(3), id_proveedor: NumberInt(2) },
    { _id: NumberInt(4), descripcion: "Queso Gouda laminado 250g", precio: 12.50, id_tipo_articulo: NumberInt(2), id_unidad_medida: NumberInt(4), id_proveedor: NumberInt(2) },
    { _id: NumberInt(5), descripcion: "Yogurt Bebible Fresa 1L", precio: 6.20, id_tipo_articulo: NumberInt(3), id_unidad_medida: NumberInt(1), id_proveedor: NumberInt(1) },
    { _id: NumberInt(6), descripcion: "Yogurt Griego Natural 500g", precio: 9.90, id_tipo_articulo: NumberInt(3), id_unidad_medida: NumberInt(4), id_proveedor: NumberInt(3) },
    { _id: NumberInt(7), descripcion: "Mantequilla con Sal 200g", precio: 8.00, id_tipo_articulo: NumberInt(4), id_unidad_medida: NumberInt(4), id_proveedor: NumberInt(3) },
    { _id: NumberInt(8), descripcion: "Crema de Leche para Repostería 946ml", precio: 14.50, id_tipo_articulo: NumberInt(4), id_unidad_medida: NumberInt(2), id_proveedor: NumberInt(2) }
];
articulos.forEach(a => {
    db.articulo.updateOne({ _id: a._id }, { $setOnInsert: a }, { upsert: true });
});

print("Inicialización de colecciones y datos completada con éxito.");
