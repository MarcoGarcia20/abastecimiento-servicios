import { confirmarAccion, notificar } from "./modal.js";
import {

    API, $, pagina, api, moneda, numero,

    fecha, estados, estadoHTML, escapeHTML,

    descripcion, contenido, panel, campo,

    formulario, activarFormulario, tabla

} from "./app.js";
const json = datos => JSON.stringify(datos);
const estadistica = (titulo, valor, nota = "") => `

    <div class="stat">

        <div class="stat-title">${escapeHTML(titulo)}</div>

        <div class="stat-number">${escapeHTML(valor)}</div>

        <div class="stat-note">${escapeHTML(nota)}</div>

    </div>

`;
const aviso = texto => `

    <div class="notice">${texto}</div>

`;
const avisoError = texto => `

    <div class="notice warning">

        ${escapeHTML(texto)}

    </div>

`;
const filaVale = vale => `

    <tr>

        <td><strong>${escapeHTML(vale.codigoVale)}</strong></td>

        <td>${estadoHTML(vale.estadoVale)}</td>

        <td>${escapeHTML(vale.codProveedor)}</td>

        <td>${numero(vale.cantidadEmitida)}</td>

        <td>${moneda(vale.importe)}</td>

    </tr>

`;
async function consultarVales() {

    return await api("");

}
function mostrarErrorPrincipal(error) {

    contenido(panel(

        "Error al cargar la información",

        avisoError(error.message)

    ));

}
// --------------------------------------------------

// PANEL PRINCIPAL

// --------------------------------------------------
async function dashboard() {

    descripcion(

        "Resumen general de vales, operaciones y consumo."

    );
    contenido(`

        <div id="indicadores" class="stats"></div>
        <div class="grid-2">

            ${panel(

                "Accesos rápidos",

                `<div class="quick-grid">

                    ${[

                        ["/pages/registrar.html", "＋", "Registrar vale"],

                        ["/pages/autorizar.html", "✓", "Autorizar vale"],

                        ["/pages/atencion.html", "◈", "Registrar atención"],

                        ["/pages/facturas.html", "▤", "Asociar factura"],

                        ["/pages/anular.html", "⊗", "Anular vale"],

                        ["/pages/pdf.html", "▧", "Generar PDF"],

                        ["/pages/gastos.html", "▥", "Consultar gastos"]

                    ].map(([url, icono, titulo]) => `

                        <a class="quick-link" href="${url}">

                            <span class="quick-icon">${icono}</span>

                            ${titulo}

                        </a>

                    `).join("")}

                </div>`

            )}
            ${panel(

                "Información del sistema",

                aviso(`

                    <strong>Flujo operativo</strong>

                    <p>1. Registrar un vale de combustible.</p>

                    <p>2. Autorizar su utilización.</p>

                    <p>3. Registrar la atención y el consumo real.</p>

                    <p>4. Asociar el vale a una factura.</p>

                    <p>La anulación es un proceso alternativo.</p>

                `)

            )}

        </div>
        ${panel(

            "Vales registrados",

            `<div id="tablaVales"></div>`,

            "Consulta en tiempo real desde PostgreSQL"

        )}

    `);
    try {

        const vales = await consultarVales();
        const emitidos = vales.filter(v =>

            v.estadoVale === 0

        ).length;
        const autorizados = vales.filter(v =>

            v.estadoVale === 1

        ).length;
        const usados = vales.filter(v =>

            v.estadoVale === 3

        ).length;
        const anulados = vales.filter(v =>

            v.estadoVale === 4

        ).length;
        $("#indicadores").innerHTML = [

            estadistica("Total de vales", vales.length),

            estadistica("Emitidos", emitidos, "Estado 0"),

            estadistica("Autorizados", autorizados, "Estado 1"),

            estadistica("Usados", usados, "Estado 3"),

            estadistica("Anulados", anulados, "Estado 4")

        ].join("");
        $("#tablaVales").innerHTML = tabla(

            ["Código", "Estado", "Proveedor", "Galones", "Importe"],

            vales.slice(-15).reverse().map(filaVale).join("")

        );

    } catch (error) {

        $("#indicadores").innerHTML =

            avisoError(error.message);

    }

}
// --------------------------------------------------

// SERVICIO 1 - REGISTRAR VALE

// --------------------------------------------------
function registrar() {

    descripcion(

        "Emisión de vales mediante catálogos de PostgreSQL."

    );
    const selector = (etiqueta, id, obligatorio = true) => `

        <div class="field">

            <label for="${id}">

                ${escapeHTML(etiqueta)}

                ${obligatorio ? '<span class="required">*</span>' : ''}

            </label>

            <select id="${id}" name="${id}"

                    ${obligatorio ? "required" : ""}

                    disabled>

                <option value="">Cargando...</option>

            </select>

        </div>

    `;
    const campos = [

        selector("Zonal", "codZonal"),

        selector("Localidad", "codLocalidad"),

        selector("Proveedor", "codProveedor"),

        selector("Contrato", "nroContrato", false),

        selector("Chofer operativo (Solicitante)", "codTrabajador"),
        selector("Tipo de suministro (Combustible)", "idSuministro"),
        campo("Galones emitidos", "cantidadEmitida", {

            tipo: "number",

            min: 0.01,

            step: 0.01,

            placeholder: "10.00"

        }),
        campo("Precio por galón (S/) — Según Contrato / Lista", "precio", {

            tipo: "number",

            min: 0.01,

            step: 0.01,

            placeholder: "17.80"

        }),
        selector("Centro de costo", "codCentrocosto"),

        selector("Unidad móvil", "codigoUnidad"),
        campo("Observación", "observacion", {

            tipo: "textarea",

            obligatorio: false,

            ancho: true

        })

    ];
    contenido(`

        <div class="grid-2">

            ${panel(

                "Datos para emitir un vale",

                formulario(

                    "formRegistrar",

                    campos,

                    "＋ Registrar vale"

                ),

                "Servicio 01 — Registro de combustible"

            )}
            ${panel(

                "Información del procedimiento",

                `

                <div class="notice">

                    <strong>Registro automático</strong>

                    <p>

                        Selecciona una zonal para mostrar

                        sus localidades disponibles.

                    </p>

                    <p>

                        Selecciona un proveedor para

                        consultar sus contratos.

                    </p>

                    <p>

                        El sistema asignará automáticamente

                        el código y fecha de emisión.

                    </p>

                    <p>

                        Estado inicial:

                        <strong>0 — EMITIDO</strong>.

                    </p>

                </div>

                <div id="estadoCatalogos"

                     class="catalogo-info">

                    Cargando datos...

                </div>

                `

            )}

        </div>

    `);
    const form = document.getElementById("formRegistrar");

    const boton = form.querySelector('[type="submit"]');

    const estado = document.getElementById("estadoCatalogos");
    boton.disabled = true;
    async function consultar(ruta) {

        const respuesta = await fetch(

            `/api/catalogos/${ruta}`,

            { headers: { Accept: "application/json" } }

        );
        if (!respuesta.ok) {

            throw new Error(

                `Error al consultar ${ruta}: HTTP ${respuesta.status}`

            );

        }
        return respuesta.json();

    }
    function cargarOpciones(

            id, elementos,

            placeholder = "Seleccione una opción",

            adicionales = []) {
        const select = document.getElementById(id);

        select.replaceChildren(new Option(placeholder, ""));
        for (const elemento of [...adicionales, ...elementos]) {

            select.add(new Option(

                `${elemento.nombre} (${elemento.codigo})`,

                String(elemento.codigo)

            ));

        }
        select.disabled = false;

    }
    function deshabilitar(id, mensaje) {

        const select = document.getElementById(id);

        select.replaceChildren(new Option(mensaje, ""));

        select.disabled = true;

    }
    let solicitudLocalidad = 0;
    async function cargarLocalidades() {

        const zonal = document.getElementById("codZonal").value;

        const version = ++solicitudLocalidad;
        deshabilitar("codLocalidad", "Cargando localidades...");
        if (!zonal) {

            deshabilitar(

                "codLocalidad",

                "Primero seleccione una zonal"

            );

            return;

        }
        try {

            const lista = await consultar(

                `localidades?zonal=${encodeURIComponent(zonal)}`

            );
            if (version !== solicitudLocalidad) return;
            cargarOpciones(

                "codLocalidad",

                lista,

                lista.length

                    ? "Seleccione una localidad"

                    : "Sin localidades disponibles"

            );

        } catch (error) {

            if (version !== solicitudLocalidad) return;

            deshabilitar("codLocalidad", "Error al cargar");

            estado.textContent = error.message;

        }

    }
    let suministrosActuales = [];
    let solicitudSuministros = 0;
    async function cargarSuministrosPorContrato() {
        const contrato = document.getElementById("nroContrato").value || "S/C";
        const version = ++solicitudSuministros;
        const inputPrecio = document.getElementById("precio");
        deshabilitar("idSuministro", "Cargando suministros...");
        try {
            const lista = await consultar(
                `suministros?contrato=${encodeURIComponent(contrato)}`
            );
            if (version !== solicitudSuministros) return;
            suministrosActuales = Array.isArray(lista) ? lista : [];
            const selectSum = document.getElementById("idSuministro");
            selectSum.replaceChildren(new Option("Seleccione un suministro", ""));
            for (const s of suministrosActuales) {
                const etiquetaPrecio = s.precio != null ? ` — S/ ${Number(s.precio).toFixed(2)}` : "";
                selectSum.add(new Option(
                    `${s.codigo} — ${s.nombre}${etiquetaPrecio}`,
                    String(s.codigo)
                ));
            }
            selectSum.disabled = false;
            inputPrecio.readOnly = (contrato !== "S/C" && contrato !== "");
            actualizarPrecioSuministro();
        } catch (error) {
            if (version !== solicitudSuministros) return;
            deshabilitar("idSuministro", "Error al cargar suministros");
            estado.textContent = error.message;
        }
    }

    function actualizarPrecioSuministro() {
        const codSum = document.getElementById("idSuministro").value;
        const contrato = document.getElementById("nroContrato").value || "S/C";
        const inputPrecio = document.getElementById("precio");
        const encontrado = suministrosActuales.find(s => String(s.codigo) === String(codSum));
        if (encontrado && encontrado.precio != null) {
            inputPrecio.value = Number(encontrado.precio).toFixed(2);
            inputPrecio.readOnly = (contrato !== "S/C" && contrato !== "");
        } else if (contrato !== "S/C") {
            inputPrecio.value = "";
        }
    }

    let solicitudContrato = 0;
    async function cargarContratos() {

        const proveedor =

            document.getElementById("codProveedor").value;
        const version = ++solicitudContrato;
        deshabilitar("nroContrato", "Cargando contratos...");
        if (!proveedor) {

            deshabilitar(

                "nroContrato",

                "Primero seleccione un proveedor"

            );
            await cargarSuministrosPorContrato();

            return;

        }
        try {

            const lista = await consultar(

                `contratos?proveedor=${encodeURIComponent(proveedor)}`

            );
            if (version !== solicitudContrato) return;
            cargarOpciones(

                "nroContrato",

                lista,

                "Seleccione un contrato",

                [{ codigo: "S/C", nombre: "Sin contrato (Lista de precios)" }]

            );
            document.getElementById("nroContrato").value = lista.length > 0 ? String(lista[0].codigo) : "S/C";
            await cargarSuministrosPorContrato();

        } catch (error) {

            if (version !== solicitudContrato) return;

            deshabilitar("nroContrato", "Error al cargar");

            estado.textContent = error.message;

        }

    }
    let catalogosListos = false;
    function actualizarBoton() {

        const localidad = document.getElementById("codLocalidad");

        const contrato = document.getElementById("nroContrato");
        boton.disabled = !(

            catalogosListos &&

            !localidad.disabled &&

            localidad.options.length > 1 &&

            !contrato.disabled

        );

    }
    async function cargarCatalogos() {

        try {

            const [

                zonales,

                proveedores,

                trabajadores,

                centros,

                unidades

            ] = await Promise.all([

                consultar("zonales"),

                consultar("proveedores"),

                consultar("trabajadores?cargo=CHOFER"),

                consultar("centros-costo"),

                consultar("unidades")

            ]);
            cargarOpciones("codZonal", zonales);

            cargarOpciones("codProveedor", proveedores);

            cargarOpciones("codTrabajador", trabajadores);

            cargarOpciones("codCentrocosto", centros);

            cargarOpciones("codigoUnidad", unidades);
            await cargarSuministrosPorContrato();
            deshabilitar(

                "codLocalidad",

                "Primero seleccione una zonal"

            );

            deshabilitar(

                "nroContrato",

                "Primero seleccione un proveedor"

            );
            if ([zonales, proveedores, trabajadores, centros, unidades]

                .some(lista => lista.length === 0)) {

                throw new Error(

                    "Existen catálogos vacíos. Revisa PostgreSQL."

                );

            }
            catalogosListos = true;

            estado.textContent =

                "Catálogos cargados. Seleccione zonal y proveedor.";
        } catch (error) {

            catalogosListos = false;

            estado.textContent = error.message;

        }
        actualizarBoton();

    }
    document.getElementById("codZonal")

        .addEventListener("change", async () => {

            boton.disabled = true;

            await cargarLocalidades();

            actualizarBoton();

        });
    document.getElementById("codProveedor")

        .addEventListener("change", async () => {

            boton.disabled = true;

            await cargarContratos();

            actualizarBoton();

        });
    document.getElementById("nroContrato")
        .addEventListener("change", async () => {
            await cargarSuministrosPorContrato();
        });
    document.getElementById("idSuministro")
        .addEventListener("change", () => {
            actualizarPrecioSuministro();
        });
    activarFormulario("formRegistrar", async datos => {

        const respuesta = await api("/registrar", {

            method: "POST",

            body: JSON.stringify({

                codZonal: datos.codZonal,

                codLocalidad: datos.codLocalidad,

                codProveedor: datos.codProveedor,

                nroContrato: datos.nroContrato || "S/C",

                codTrabajador: datos.codTrabajador,

                idSuministro: datos.idSuministro.trim(),

                cantidadEmitida: Number(datos.cantidadEmitida),

                precio: Number(datos.precio),

                codCentrocosto: datos.codCentrocosto,

                codigoUnidad: Number(datos.codigoUnidad),

                observacion: datos.observacion

            })

        });
        notificar(respuesta.mensaje || "Vale registrado correctamente", "success");
        return respuesta;
    });
    cargarCatalogos();

}
// --------------------------------------------------

// SERVICIO 2 - AUTORIZAR VALE

// --------------------------------------------------
function autorizar() {
    descripcion("Selecciona un vale emitido por un Chofer y el Jefe que lo autoriza.");
    contenido(`
        <div class="grid-2">
            ${panel("Autorizar un vale", `
                <form id="formAutorizar">
                    <div class="field">
                        <label for="codigoVale">Código del vale <span class="required">*</span></label>
                        <input id="codigoVale" name="codigoVale" readonly required
                               placeholder="Selecciona un vale de la tabla">
                    </div>
                    <div class="field" style="margin-top:14px">
                        <label for="dniAutorizador">Jefe autorizador <span class="required">*</span></label>
                        <select id="dniAutorizador" name="dniAutorizador" required>
                            <option value="">Cargando jefes disponibles...</option>
                        </select>
                        <small>Puede haber varios jefes en el sistema, pero solo uno autoriza el vale.</small>
                    </div>
                    <div id="detalleAutorizacion" class="seleccion-detalle" hidden></div>
                    <div class="actions">
                        <button id="btnAutorizar" type="submit" class="btn btn-primary" disabled>✓ Autorizar vale</button>
                        <button id="btnLimpiarAutorizacion" type="button" class="btn btn-secondary">Limpiar</button>
                    </div>
                    <div id="resultado" class="result" role="status"></div>
                </form>`, "Servicio 02 — Estado 0 a estado 1")}
            ${panel("Condiciones de autorización", aviso(`
                <p>Solo se autorizan vales activos en estado <strong>0 — EMITIDO</strong>.</p>
                <p>El vale es generado por un <strong>Chofer Operativo</strong> y autorizado por un <strong>Jefe</strong>.</p>
                <p>Una misma persona <strong>no puede autorizar su propio vale</strong>.</p>
                <p>Aunque existan varios jefes, <strong>solo un jefe autoriza cada vale</strong> (pasa a <strong>1 — AUTORIZADO</strong>).</p>
            `))}
        </div>
        ${panel("Vales disponibles para autorizar", `
            <div class="factura-toolbar">
                <strong id="totalEmitidos">Cargando vales...</strong>
                <button id="actualizarEmitidos" type="button" class="btn btn-secondary">Actualizar</button>
            </div>
            <div id="tablaEmitidos" class="table-wrap"></div>
            <div id="errorEmitidos" role="status"></div>
        `)}
    `);

    const el = id => document.getElementById(id);
    let disponibles = [];
    let seleccionado = null;
    let procesando = false;

    async function cargarJefes() {
        try {
            const resp = await fetch("/api/catalogos/trabajadores?cargo=JEFE", {
                headers: { Accept: "application/json" }
            });
            if (!resp.ok) throw new Error("No se pudieron cargar los jefes autorizadores.");
            const jefes = await resp.json();
            const sel = el("dniAutorizador");
            sel.replaceChildren(new Option("Seleccione el Jefe que autoriza", ""));
            for (const j of jefes) {
                sel.add(new Option(`${j.nombre} (DNI: ${j.codigo} — ${j.extra || "JEFE"})`, String(j.codigo)));
            }
            if (jefes.length > 0) {
                sel.value = String(jefes[0].codigo);
            }
        } catch (err) {
            avisar(err.message, true);
        }
    }

    function actualizarBotonAutorizar() {
        el("btnAutorizar").disabled = procesando || !seleccionado || !el("dniAutorizador").value;
    }

    function limpiar() {
        seleccionado = null;
        el("codigoVale").value = "";
        el("detalleAutorizacion").hidden = true;
        el("detalleAutorizacion").replaceChildren();
        actualizarBotonAutorizar();
    }

    function avisar(texto, error = false) {
        const caja = el("resultado");
        caja.className = `result visible ${error ? "error" : ""}`;
        caja.textContent = texto;
    }

    function seleccionar(codigo) {
        const vale = disponibles.find(v => v.codigoVale === codigo);
        if (!vale || procesando) return;
        seleccionado = codigo;
        el("codigoVale").value = codigo;
        const detalle = el("detalleAutorizacion");
        detalle.hidden = false;
        detalle.innerHTML = `
            <strong>Vale seleccionado: ${escapeHTML(codigo)}</strong>
            <div class="seleccion-datos">
                <div><span>Chofer emisor (DNI)</span><strong>${escapeHTML(vale.codTrabajador)}</strong></div>
                <div><span>Proveedor</span><strong>${escapeHTML(vale.codProveedor)}</strong></div>
                <div><span>Galones emitidos</span><strong>${numero(vale.cantidadEmitida)}</strong></div>
                <div><span>Precio contrato/lista</span><strong>${moneda(vale.precio)}</strong></div>
                <div><span>Estado</span><strong>EMITIDO</strong></div>
            </div>`;
        actualizarBotonAutorizar();
        el("resultado").className = "result";
        el("formAutorizar").scrollIntoView({behavior: "smooth", block: "start"});
    }

    function dibujar() {
        el("totalEmitidos").textContent = `${disponibles.length} vale(s) emitidos`;
        const filas = disponibles.map(vale => `
            <tr>
                <td><strong>${escapeHTML(vale.codigoVale)}</strong></td>
                <td>${estadoHTML(vale.estadoVale)}</td>
                <td>${escapeHTML(vale.codTrabajador)}</td>
                <td>${escapeHTML(vale.codProveedor)}</td>
                <td>${numero(vale.cantidadEmitida)}</td>
                <td>${moneda(vale.precio)}</td>
                <td><button type="button" class="btn btn-secondary btn-tabla seleccionar-emitido"
                    data-codigo="${escapeHTML(vale.codigoVale)}">Seleccionar</button></td>
            </tr>`).join("");
        el("tablaEmitidos").innerHTML = tabla(
            ["Código", "Estado", "Chofer (DNI)", "Proveedor", "Galones", "Precio", "Acción"], filas
        );
    }

    async function cargar() {
        el("actualizarEmitidos").disabled = true;
        try {
            const datos = await consultarVales();
            if (!Array.isArray(datos)) throw new Error("La API no devolvió una lista válida.");
            disponibles = datos.filter(v => Number(v.estadoVale) === 0 && v.estado === true);
            if (seleccionado && !disponibles.some(v => v.codigoVale === seleccionado)) limpiar();
            dibujar();
            el("errorEmitidos").textContent = "";
        } catch (error) {
            disponibles = [];
            limpiar();
            dibujar();
            el("errorEmitidos").textContent = error.message;
        } finally {
            el("actualizarEmitidos").disabled = false;
        }
    }

    el("tablaEmitidos").addEventListener("click", event => {
        const boton = event.target.closest(".seleccionar-emitido");
        if (boton) seleccionar(boton.dataset.codigo);
    });
    el("dniAutorizador").addEventListener("change", actualizarBotonAutorizar);
    el("actualizarEmitidos").addEventListener("click", cargar);
    el("btnLimpiarAutorizacion").addEventListener("click", () => {
        limpiar();
        el("resultado").className = "result";
    });

    el("formAutorizar").addEventListener("submit", async event => {
        event.preventDefault();
        const dniAutorizador = el("dniAutorizador").value;
        if (procesando || !seleccionado || !dniAutorizador) return;
        const codigo = seleccionado;
        if (!await confirmarAccion({ titulo: "Autorizar vale", mensaje: `¿Deseas autorizar el vale ${codigo} como Jefe DNI ${dniAutorizador}?`, detalle: "El vale pasará del estado Emitido a Autorizado y quedará sellado por este Jefe.", confirmar: "Sí, autorizar", tipo: "info" })) return;
        procesando = true;
        actualizarBotonAutorizar();
        try {
            const respuesta = await api("/autorizar", {
                method: "PUT",
                body: JSON.stringify({ codigoVale: codigo, dniAutorizador })
            });
            limpiar();
            await cargar();
            avisar(respuesta.mensaje || `Vale ${codigo} autorizado correctamente.`);
            notificar(respuesta.mensaje || "Vale autorizado correctamente", "success");
        } catch (error) {
            avisar(error.message, true);
            notificar(error.message, "error");
            await cargar();
        } finally {
            procesando = false;
            actualizarBotonAutorizar();
        }
    });

    cargarJefes();
    cargar();
}

// --------------------------------------------------

// SERVICIO 3 - REGISTRAR ATENCIÓN

// --------------------------------------------------
function atencion() {
    descripcion("Selecciona un vale autorizado y registra su consumo real (el ticket lo genera el sistema).");
    contenido(`
        <div class="grid-2">
            ${panel("Registrar consumo real", `
                <form id="formAtencion">
                    <div class="field">
                        <label for="codigoVale">Código del vale <span class="required">*</span></label>
                        <input id="codigoVale" name="codigoVale" readonly required
                               placeholder="Selecciona un vale autorizado">
                    </div>
                    <div id="detalleValeAtencion" class="seleccion-detalle" hidden></div>
                    <div class="form-grid" style="margin-top:18px">
                        <div class="field">
                            <label for="cantidadConsumida">Galones consumidos <span class="required">*</span></label>
                            <input type="number" id="cantidadConsumida" name="cantidadConsumida"
                                   min="0.01" step="0.01" placeholder="0.00" required>
                        </div>
                        <div class="field">
                            <label for="precioReal">Precio por galón (S/) <span class="required">*</span></label>
                            <input type="number" id="precioReal" name="precioReal"
                                   min="0.01" step="0.01" placeholder="0.00" readonly required>
                        </div>
                        <div class="field full">
                            <label for="ticketInfo">Ticket del sistema</label>
                            <input id="ticketInfo" type="text" readonly
                                   value="Autogenerado por el sistema al guardar (TCK-AAAA-NNNNN)">
                            <small>El número de ticket es generado automáticamente por el sistema.</small>
                        </div>
                    </div>
                    <div class="factura-resumen">
                        <div><span>Galones autorizados</span><strong id="galonesAutorizados">0.00</strong></div>
                        <div><span>Galones no usados (se cierran)</span><strong id="diferenciaGalones">0.00</strong></div>
                        <div class="factura-total"><span>Importe total de atención</span>
                             <strong id="importeAtencion">S/ 0.00</strong></div>
                    </div>
                    <div class="actions">
                        <button id="btnRegistrarAtencion" type="submit" class="btn btn-primary" disabled>
                            Registrar atención
                        </button>
                        <button id="btnLimpiarAtencion" type="button" class="btn btn-secondary">Limpiar</button>
                    </div>
                    <div id="resultado" class="result" role="status"></div>
                </form>`, "Servicio 03 — Atención del combustible")}
            ${panel("Reglas de atención", aviso(`
                <p>El vale debe estar en estado <strong>1 — AUTORIZADO</strong>.</p>
                <p><strong>No se puede usar más de lo autorizado</strong> (máximo la cantidad emitida).</p>
                <p>Si un vale es de 20 galones y solo se usan 15, <strong>ahí se cierra definitivamente</strong> en estado <strong>3 — USADO</strong>.</p>
                <p><strong>El número de ticket lo genera automáticamente el sistema.</strong></p>
                <p>El precio proviene del contrato pactado o de la lista de precios.</p>
            `))}
        </div>
        ${panel("Vales autorizados", `
            <div class="factura-toolbar">
                <strong id="totalAutorizados">Cargando vales...</strong>
                <button id="actualizarAutorizados" type="button" class="btn btn-secondary">Actualizar</button>
            </div>
            <div id="tablaAutorizados" class="table-wrap"></div>
            <div id="errorAutorizados" role="status"></div>
        `)}
    `);

    const el = id => document.getElementById(id);
    let disponibles = [];
    let seleccionado = null;
    let procesando = false;

    function avisar(texto, error = false) {
        const caja = el("resultado");
        caja.className = `result visible ${error ? "error" : ""}`;
        caja.textContent = texto;
    }

    function limpiar() {
        seleccionado = null;
        el("formAtencion").reset();
        el("codigoVale").value = "";
        el("ticketInfo").value = "Autogenerado por el sistema al guardar (TCK-AAAA-NNNNN)";
        el("detalleValeAtencion").hidden = true;
        el("detalleValeAtencion").replaceChildren();
        el("galonesAutorizados").textContent = "0.00";
        el("diferenciaGalones").textContent = "0.00";
        el("importeAtencion").textContent = moneda(0);
        el("btnRegistrarAtencion").disabled = true;
    }

    function calcular() {
        const limite = Number(seleccionado?.cantidadEmitida || 0);
        const cantidadTexto = el("cantidadConsumida").value;
        const precioTexto = el("precioReal").value;
        const cantidad = Number(cantidadTexto);
        const precio = Number(precioTexto);
        const tieneCantidad = cantidadTexto.trim() !== "";
        const tienePrecio = precioTexto.trim() !== "";
        el("galonesAutorizados").textContent = numero(limite);
        el("diferenciaGalones").textContent = numero(
            seleccionado && tieneCantidad ? Math.max(0, limite - cantidad) : limite
        );
        el("importeAtencion").textContent = moneda(
            tieneCantidad && tienePrecio && Number.isFinite(cantidad * precio)
                ? cantidad * precio : 0
        );
        const valido = seleccionado !== null && tieneCantidad && tienePrecio &&
            Number.isFinite(cantidad) && Number.isFinite(precio) &&
            cantidad > 0 && cantidad <= limite && precio > 0 &&
            el("formAtencion").checkValidity();
        el("btnRegistrarAtencion").disabled = procesando || !valido;
    }

    function seleccionar(codigo) {
        const vale = disponibles.find(v => v.codigoVale === codigo);
        if (!vale || procesando) return;
        seleccionado = vale;
        el("codigoVale").value = codigo;
        el("cantidadConsumida").value = "";
        el("cantidadConsumida").max = Number(vale.cantidadEmitida || 0).toFixed(2);
        el("precioReal").value = vale.precio != null
            ? Number(vale.precio).toFixed(2) : "";
        el("precioReal").readOnly = Boolean(vale.nroContrato);
        const detalle = el("detalleValeAtencion");
        detalle.hidden = false;
        detalle.innerHTML = `
            <strong>Vale autorizado: ${escapeHTML(codigo)}</strong>
            <div class="seleccion-datos">
                <div><span>Proveedor</span><strong>${escapeHTML(vale.codProveedor)}</strong></div>
                <div><span>Contrato</span><strong>${escapeHTML(vale.nroContrato || "S/C")}</strong></div>
                <div><span>Suministro</span><strong>${escapeHTML(vale.idSuministro)}</strong></div>
                <div><span>Jefe Autorizador</span><strong>${escapeHTML(vale.usuarioAutoriza || "Registrado")}</strong></div>
            </div>`;
        el("resultado").className = "result";
        calcular();
        el("formAtencion").scrollIntoView({behavior: "smooth", block: "start"});
    }

    function dibujar() {
        el("totalAutorizados").textContent = `${disponibles.length} vale(s) autorizados`;
        const filas = disponibles.map(vale => `
            <tr>
                <td><strong>${escapeHTML(vale.codigoVale)}</strong></td>
                <td>${escapeHTML(vale.codProveedor)}</td>
                <td>${escapeHTML(vale.nroContrato || "S/C")}</td>
                <td>${numero(vale.cantidadEmitida)}</td>
                <td>${moneda(vale.precio)}</td>
                <td>${estadoHTML(vale.estadoVale)}</td>
                <td><button type="button" class="btn btn-secondary btn-tabla seleccionar-autorizado"
                    data-codigo="${escapeHTML(vale.codigoVale)}">Seleccionar</button></td>
            </tr>`).join("");
        el("tablaAutorizados").innerHTML = tabla(
            ["Código", "Proveedor", "Contrato", "Galones autorizados", "Precio", "Estado", "Acción"], filas
        );
    }

    async function cargar() {
        el("actualizarAutorizados").disabled = true;
        try {
            const datos = await consultarVales();
            if (!Array.isArray(datos)) throw new Error("La API no devolvió una lista válida.");
            disponibles = datos.filter(v => Number(v.estadoVale) === 1 && v.estado === true);
            if (seleccionado && !disponibles.some(v => v.codigoVale === seleccionado.codigoVale)) limpiar();
            dibujar();
            el("errorAutorizados").textContent = "";
        } catch (error) {
            disponibles = [];
            limpiar();
            dibujar();
            el("errorAutorizados").textContent = error.message;
        } finally {
            el("actualizarAutorizados").disabled = false;
        }
    }

    el("tablaAutorizados").addEventListener("click", event => {
        const boton = event.target.closest(".seleccionar-autorizado");
        if (boton) seleccionar(boton.dataset.codigo);
    });
    el("cantidadConsumida").addEventListener("input", calcular);
    el("precioReal").addEventListener("input", calcular);
    el("actualizarAutorizados").addEventListener("click", cargar);
    el("btnLimpiarAtencion").addEventListener("click", () => {
        limpiar();
        el("resultado").className = "result";
    });

    el("formAtencion").addEventListener("submit", async event => {
        event.preventDefault();
        if (procesando || !seleccionado) return;
        calcular();
        if (el("btnRegistrarAtencion").disabled) return;
        const codigo = seleccionado.codigoVale;
        const cantidadConsumida = Number(el("cantidadConsumida").value);
        const precioReal = Number(el("precioReal").value);
        if (!await confirmarAccion({ titulo: "Registrar atención", mensaje: `¿Confirmas la atención y cierre del vale ${codigo}?`, detalle: `Galones consumidos: ${numero(cantidadConsumida)} de ${numero(seleccionado.cantidadEmitida)} | Precio: ${moneda(precioReal)} | Total: ${moneda(cantidadConsumida * precioReal)}`, confirmar: "Registrar atención", tipo: "info" })) return;
        procesando = true;
        calcular();
        try {
            const respuesta = await api("/registrar-atencion", {
                method: "PUT",
                body: JSON.stringify({
                    codigoVale: codigo,
                    cantidadConsumida,
                    precioReal
                })
            });
            limpiar();
            await cargar();
            avisar((respuesta.mensaje || "Atención registrada correctamente.") +
                " | Importe: " + moneda(respuesta.importe));
            notificar(respuesta.mensaje || "Atención registrada correctamente", "success");
        } catch (error) {
            avisar(error.message, true);
            notificar(error.message, "error");
            await cargar();
        } finally {
            procesando = false;
            calcular();
        }
    });
    cargar();
}

// --------------------------------------------------

// SERVICIO 4 - ASOCIAR FACTURA

// --------------------------------------------------
function facturas() {
    descripcion(

        "Selecciona vales consumidos y asócialos a una factura."

    );
    let pendientes = [];

    let seleccionados = new Set();

    let proveedorSeleccionado = null;

    let cargando = false;
    contenido(`

        <div class="grid-2">
            ${panel(

                "Datos de la factura",

                `

                <form id="formFactura">
                    <div class="field">

                        <label for="codigoFactura">

                            Número de factura

                            <span class="required">*</span>

                        </label>
                        <input

                            type="number"

                            id="codigoFactura"

                            name="codigoFactura"

                            min="1"

                            max="2147483647"

                            step="1"

                            placeholder="Ejemplo: 1055"

                            required

                        >

                    </div>
                    <div class="factura-resumen">

                        <div>

                            <span>Vales seleccionados</span>

                            <strong id="cantidadSeleccionados">0</strong>

                        </div>
                        <div>

                            <span>Proveedor seleccionado</span>

                            <strong id="proveedorSeleccionado">

                                Ninguno

                            </strong>

                        </div>
                        <div class="factura-total">

                            <span>Importe total</span>

                            <strong id="totalSeleccionado">

                                S/ 0.00

                            </strong>

                        </div>

                    </div>
                    <div class="actions">

                        <button

                            type="submit"

                            class="btn btn-primary"

                            id="btnAsociar"

                            disabled

                        >

                            Asociar factura

                        </button>
                        <button

                            type="button"

                            class="btn btn-secondary"

                            id="btnLimpiarSeleccion"

                        >

                            Limpiar selección

                        </button>

                    </div>
                    <div id="resultado"

                         class="result"

                         role="status">

                    </div>
                </form>

                `,

                "Servicio 04 — Asociación de vales consumidos"

            )}
            ${panel(

                "Reglas de facturación",

                `

                <div class="notice">

                    <strong>Condiciones de asociación</strong>
                    <p>

                        Solo se mostrarán vales en estado

                        <strong>3 — USADO</strong>

                        y sin factura asociada.

                    </p>
                    <p>

                        Selecciona uno o varios vales

                        de un mismo proveedor.

                    </p>
                    <p>

                        El sistema calculará el

                        importe total automáticamente.

                    </p>
                    <p>

                        Los vales facturados dejarán

                        de aparecer entre los pendientes.

                    </p>

                </div>

                `

            )}

        </div>
        ${panel(

            "Vales pendientes de facturar",

            `

            <div class="factura-toolbar">

                <div>

                    <strong id="cantidadPendientes">

                        Cargando vales...

                    </strong>

                    <p>

                        Selecciona los vales que

                        deseas asociar a la factura.

                    </p>

                </div>
                <button

                    type="button"

                    id="btnActualizarPendientes"

                    class="btn btn-secondary"

                >

                    Actualizar

                </button>

            </div>
            <div class="table-wrap">

                <table class="tabla-facturas">

                    <thead>

                        <tr>

                            <th>Seleccionar</th>

                            <th>Código de vale</th>

                            <th>Proveedor (RUC)</th>

                            <th>Galones</th>

                            <th>Precio real</th>

                            <th>Importe</th>

                        </tr>

                    </thead>
                    <tbody id="cuerpoPendientes">

                        <tr>

                            <td colspan="6" class="empty">

                                Cargando información...

                            </td>

                        </tr>

                    </tbody>

                </table>

            </div>
            <div id="mensajePendientes"></div>

            `,

            "Vales consumidos disponibles para facturación"

        )}
        ${panel(

            "Consultar facturas asociadas",

            `

            <form id="formBuscarFactura"

                  class="factura-buscador">
                <div class="field">

                    <label for="buscarCodigoFactura">

                        Número de factura

                    </label>
                    <input

                        type="number"

                        id="buscarCodigoFactura"

                        min="1"

                        max="2147483647"

                        step="1"

                        placeholder="Ejemplo: 1054"

                        required

                    >

                </div>
                <button

                    type="submit"

                    class="btn btn-primary"

                >

                    Buscar factura

                </button>

            </form>
            <div id="resultadoBusquedaFactura">

                <div class="empty">

                    Ingresa un número para consultar

                    sus vales asociados.

                </div>

            </div>

            `,

            "Consulta los vales vinculados a una factura existente"

        )}

    `);
    const $id = id => document.getElementById(id);
    const codigoFactura = $id("codigoFactura");

    const btnAsociar = $id("btnAsociar");
    // ---------------------------------------------

    // UTILIDADES

    // ---------------------------------------------
    function obtenerProveedor(vale) {

        return String(vale.codProveedor ?? "").trim();

    }
    function obtenerCodigo(vale) {

        return String(vale.codigoVale ?? "").trim();

    }
    function cantidad(vale) {

        return Number(vale.cantidadConsumida ?? 0);

    }
    function importe(vale) {

        return Number(vale.importe ?? 0);

    }
    function normalizarSeleccion() {

        const disponibles = new Set(

            pendientes.map(obtenerCodigo)

        );
        seleccionados = new Set(

            [...seleccionados].filter(codigo =>

                disponibles.has(codigo)

            )

        );
        const primero = pendientes.find(vale =>

            seleccionados.has(obtenerCodigo(vale))

        );
        proveedorSeleccionado = primero

            ? obtenerProveedor(primero)

            : null;

    }
    function seleccionActual() {

        return pendientes.filter(vale =>

            seleccionados.has(obtenerCodigo(vale))

        );

    }
    function actualizarResumen() {

        const vales = seleccionActual();
        const total = vales.reduce(

            (suma, vale) => suma + importe(vale),

            0

        );
        $id("cantidadSeleccionados").textContent =

            vales.length;
        $id("proveedorSeleccionado").textContent =

            proveedorSeleccionado || "Ninguno";
        $id("totalSeleccionado").textContent =

            moneda(total);
        btnAsociar.disabled =

            cargando ||

            vales.length === 0 ||

            !codigoFactura.validity.valid;

    }
    function mensaje(texto, error = false) {

        const caja = $id("resultado");
        caja.className =

            `result visible ${error ? "error" : ""}`;
        caja.replaceChildren();
        const titulo = document.createElement("h3");

        titulo.textContent = error

            ? "No se pudo realizar la operación"

            : "Operación completada";
        const parrafo = document.createElement("p");

        parrafo.textContent = texto;
        caja.append(titulo, parrafo);

    }
    function mostrarAvisoTabla(texto) {

        $id("mensajePendientes").textContent = texto;

    }
    // ---------------------------------------------

    // DIBUJAR VALES PENDIENTES

    // ---------------------------------------------
    function dibujarPendientes() {
        normalizarSeleccion();
        $id("cantidadPendientes").textContent =

            `${pendientes.length} vale(s) pendientes`;
        const tbody = $id("cuerpoPendientes");

        tbody.replaceChildren();
        if (pendientes.length === 0) {

            const fila = tbody.insertRow();

            const celda = fila.insertCell();
            celda.colSpan = 6;

            celda.className = "empty";

            celda.textContent =

                "No hay vales pendientes de facturar.";
            actualizarResumen();

            return;

        }
        pendientes.forEach(vale => {
            const codigo = obtenerCodigo(vale);

            const proveedor = obtenerProveedor(vale);
            const fila = tbody.insertRow();
            const celdaCheck = fila.insertCell();
            const check = document.createElement("input");

            check.type = "checkbox";

            check.className = "factura-checkbox";

            check.value = codigo;

            check.checked = seleccionados.has(codigo);
            check.setAttribute(

                "aria-label",

                `Seleccionar vale ${codigo}`

            );
            // Evita seleccionar proveedores distintos

            if (proveedorSeleccionado &&

                proveedorSeleccionado !== proveedor &&

                !check.checked) {
                check.disabled = true;

                check.title =

                    "Este vale pertenece a otro proveedor";

            }
            celdaCheck.appendChild(check);
            const celdaCodigo = fila.insertCell();

            const textoCodigo =

                document.createElement("strong");
            textoCodigo.textContent = codigo;

            celdaCodigo.appendChild(textoCodigo);
            fila.insertCell().textContent = proveedor;
            fila.insertCell().textContent =

                numero(cantidad(vale));
            fila.insertCell().textContent =

                moneda(vale.precioReal);
            fila.insertCell().textContent =

                moneda(importe(vale));
            if (check.checked) {

                fila.classList.add("fila-seleccionada");

            }

        });
        actualizarResumen();

    }
    // ---------------------------------------------

    // CARGAR VALES DESDE SPRING BOOT

    // ---------------------------------------------
    async function cargarPendientes() {
        $id("btnActualizarPendientes").disabled = true;
        try {

            const datos = await api("/pendientes-factura");
            if (!Array.isArray(datos)) {

                throw new Error(

                    "El servidor no devolvió una lista válida."

                );

            }
            // Filtro adicional de seguridad visual.

            // El backend realiza las validaciones reales.

            pendientes = datos.filter(vale =>

                Number(vale.estadoVale) === 3 &&

                vale.codigoFactura == null

            );
            dibujarPendientes();

            mostrarAvisoTabla("");
        } catch (error) {

            pendientes = [];

            seleccionados.clear();

            proveedorSeleccionado = null;

            dibujarPendientes();

            mostrarAvisoTabla(

                "No se pudieron cargar los vales: "

                + error.message

            );
        } finally {

            $id("btnActualizarPendientes").disabled = false;

        }

    }
    // ---------------------------------------------

    // SELECCIONAR Y DESELECCIONAR VALES

    // ---------------------------------------------
    $id("cuerpoPendientes").addEventListener(

        "change",

        event => {
            if (!event.target.matches(

                    ".factura-checkbox")) {

                return;

            }
            const codigo = event.target.value;
            const vale = pendientes.find(v =>

                obtenerCodigo(v) === codigo

            );
            if (!vale) return;
            const proveedor = obtenerProveedor(vale);
            if (event.target.checked) {
                if (proveedorSeleccionado &&

                    proveedorSeleccionado !== proveedor) {
                    event.target.checked = false;
                    mensaje(

                        "Solo puedes asociar vales "

                        + "del mismo proveedor.",

                        true

                    );
                    return;

                }
                seleccionados.add(codigo);

                proveedorSeleccionado = proveedor;
            } else {
                seleccionados.delete(codigo);
                if (seleccionados.size === 0) {

                    proveedorSeleccionado = null;

                }

            }
            dibujarPendientes();

        }

    );
    // ---------------------------------------------

    // LIMPIAR SELECCIÓN

    // ---------------------------------------------
    $id("btnLimpiarSeleccion").addEventListener(

        "click",

        () => {
            seleccionados.clear();

            proveedorSeleccionado = null;
            $id("resultado").className = "result";
            dibujarPendientes();

        }

    );
    codigoFactura.addEventListener(

        "input",

        actualizarResumen

    );
    // ---------------------------------------------

    // ASOCIAR FACTURA

    // ---------------------------------------------
    $id("formFactura").addEventListener(

        "submit",

        async event => {
            event.preventDefault();
            const vales = seleccionActual();
            if (vales.length === 0) {

                mensaje(

                    "Selecciona al menos un vale.",

                    true

                );

                return;

            }
            const proveedores = new Set(

                vales.map(obtenerProveedor)

            );
            if (proveedores.size !== 1) {

                mensaje(

                    "Todos los vales deben pertenecer "

                    + "al mismo proveedor.",

                    true

                );

                return;

            }
            if (!codigoFactura.validity.valid) {

                mensaje(

                    "Ingresa un número de factura válido.",

                    true

                );

                return;

            }
            const numeroFactura =

                Number(codigoFactura.value);
            if (!Number.isSafeInteger(numeroFactura) ||

                numeroFactura < 1 ||

                numeroFactura > 2147483647) {
                mensaje(

                    "El número de factura debe ser "

                    + "un entero positivo válido.",

                    true

                );

                return;

            }
            const codigosVales =

                vales.map(obtenerCodigo);
            const total = vales.reduce(

                (suma, vale) => suma + importe(vale),

                0

            );
            const confirmar = await confirmarAccion({ titulo: "Asociar factura", mensaje: `¿Asociar ${codigosVales.length} vale(s) a la factura ${numeroFactura}?`, detalle: `Proveedor: ${proveedorSeleccionado} | Importe total: ${moneda(total)}`, confirmar: "Asociar factura", tipo: "info" });
            if (!confirmar) return;
            cargando = true;

            actualizarResumen();
            try {
                // Evitar asociar una factura ya utilizada

                // con vales de un proveedor distinto.

                const existentes = await api(

                    `/factura/${numeroFactura}`

                );
                if (existentes.length > 0) {
                    const otrosProveedores = existentes.some(

                        vale => obtenerProveedor(vale)

                            !== proveedorSeleccionado

                    );
                    if (otrosProveedores) {

                        throw new Error(

                            "La factura ya tiene vales "

                            + "de otro proveedor asociado."

                        );

                    }

                }
                // El backend hace las validaciones

                // definitivas de estado y proveedor.

                const respuesta = await api(

                    "/asociar-factura",

                    {

                        method: "PUT",

                        body: JSON.stringify({

                            codigoFactura: numeroFactura,

                            codigosVales

                        })

                    }

                );
                mensaje(

                    respuesta.mensaje ||

                    "Factura asociada correctamente."

                );
                notificar(respuesta.mensaje || "Factura asociada correctamente", "success");
                seleccionados.clear();

                proveedorSeleccionado = null;
                // Actualizar tabla de pendientes

                await cargarPendientes();
                // Mostrar el detalle asociado

                $id("buscarCodigoFactura").value =

                    numeroFactura;
                await buscarFactura(numeroFactura);
            } catch (error) {
                mensaje(error.message, true);
                // Recargar para evitar selecciones obsoletas

                await cargarPendientes();
            } finally {

                cargando = false;

                actualizarResumen();

            }

        }

    );
    // ---------------------------------------------

    // CONSULTAR FACTURA ASOCIADA

    // ---------------------------------------------
    async function buscarFactura(numeroFactura) {
        const contenedor =

            $id("resultadoBusquedaFactura");
        contenedor.innerHTML =

            '<div class="empty">Consultando factura...</div>';
        try {
            const vales = await api(

                `/factura/${numeroFactura}`

            );
            if (!Array.isArray(vales) ||

                vales.length === 0) {
                contenedor.innerHTML = `

                    <div class="empty">

                        No existen vales asociados

                        a la factura

                        ${escapeHTML(numeroFactura)}.

                    </div>

                `;

                return;

            }
            const total = vales.reduce(

                (suma, vale) => suma + importe(vale),

                0

            );
            const proveedores = [

                ...new Set(vales.map(obtenerProveedor))

            ];
            const filas = vales.map(vale => `

                <tr>

                    <td>

                        <strong>

                            ${escapeHTML(vale.codigoVale)}

                        </strong>

                    </td>

                    <td>${escapeHTML(vale.codProveedor)}</td>

                    <td>${numero(vale.cantidadConsumida)}</td>

                    <td>${moneda(vale.importe)}</td>

                    <td>

                        ${estadoHTML(vale.estadoVale)}

                    </td>

                </tr>

            `).join("");
            contenedor.innerHTML = `

                <div class="factura-detalle-resumen">

                    <div>

                        <small>Factura</small>

                        <strong>

                            N.º ${escapeHTML(numeroFactura)}

                        </strong>

                    </div>
                    <div>

                        <small>Proveedor(es)</small>

                        <strong>

                            ${escapeHTML(proveedores.join(", "))}

                        </strong>

                    </div>
                    <div>

                        <small>Vales asociados</small>

                        <strong>${vales.length}</strong>

                    </div>
                    <div>

                        <small>Importe total</small>

                        <strong>${moneda(total)}</strong>

                    </div>

                </div>
                ${tabla(

                    [

                        "Código",

                        "Proveedor",

                        "Galones",

                        "Importe",

                        "Estado"

                    ],

                    filas

                )}

            `;
        } catch (error) {
            contenedor.innerHTML = `

                <div class="notice warning">

                    ${escapeHTML(error.message)}

                </div>

            `;

        }

    }
    $id("formBuscarFactura").addEventListener(

        "submit",

        async event => {
            event.preventDefault();
            const numeroFactura =

                Number($id("buscarCodigoFactura").value);
            if (!Number.isSafeInteger(numeroFactura) ||

                numeroFactura < 1 ||

                numeroFactura > 2147483647) {

                return;

            }
            await buscarFactura(numeroFactura);

        }

    );
    // Carga inicial

    actualizarResumen();

    cargarPendientes();

}
// --------------------------------------------------

// SERVICIO 5 - ANULAR VALE

// --------------------------------------------------
function anular() {

    descripcion(

        "Anula vales no consumidos y registra su motivo."

    );
    contenido(`

        <div class="grid-2">

            ${panel(

                "Solicitud de anulación",

                formulario(

                    "formAnular",

                    [

                        campo("Código del vale", "codigoVale", {

                            maxlength: 10,

                            placeholder: "2026110003",

                            ancho: true

                        }),

                        campo(

                            "Motivo de la anulación",

                            "observacionAnulacion",

                            {

                                tipo: "textarea",

                                ancho: true,

                                placeholder: "Indique el motivo..."

                            }

                        )

                    ],

                    "⊗ Anular vale",

                    true

                ),

                "Servicio 05 — Anulación"

            )}
            ${panel(

                "Condiciones de anulación",

                `<div class="notice warning">

                    Solo pueden anularse vales en estado

                    <strong>0 — EMITIDO</strong> o

                    <strong>1 — AUTORIZADO</strong>.

                    <p>

                        Los vales atendidos, facturados

                        o ya anulados serán rechazados.

                    </p>

                    <p>

                        Se registrarán la fecha y el motivo.

                    </p>

                </div>`

            )}

        </div>
        ${panel(

            "Vales candidatos a anulación",

            `<div id="valesDisponibles"></div>`

        )}

    `);
    activarFormulario("formAnular", async d => {
        const codigo = String(d.codigoVale || "").trim();
        const ok = await confirmarAccion({
            titulo: "Anular vale",
            mensaje: `¿Seguro que deseas anular el vale ${codigo}?`,
            detalle: `Motivo: ${d.observacionAnulacion || "Sin motivo"}. Esta acción cambiará el estado del vale a ANULADO.`,
            confirmar: "Sí, anular vale",
            tipo: "danger"
        });
        if (!ok) return { mensaje: "Anulación cancelada" };
        const respuesta = await api("/anular", {
            method: "PUT",
            body: json(d)
        });
        notificar(respuesta.mensaje || "Vale anulado correctamente", "success");
        return respuesta;
    });
    cargarTablaVales("valesDisponibles", [0, 1]);

}
// --------------------------------------------------

// SERVICIO 6 - GENERAR PDF

// --------------------------------------------------
function pdf() {

    descripcion(

        "Genera documentos PDF de los vales registrados."

    );
    contenido(`

        <div class="grid-2">

            ${panel(

                "Generar documento PDF",

                formulario(

                    "formPdf",

                    [

                        campo("Código del vale", "codigoVale", {

                            maxlength: 10,

                            placeholder: "2026110002",

                            ancho: true

                        })

                    ],

                    "▧ Descargar PDF"

                ),

                "Servicio 06 — Comprobante de vale"

            )}
            ${panel(

                "Contenido del documento",

                aviso(`

                    El PDF incluirá los datos del vale,

                    cantidad emitida, proveedor, trabajador,

                    unidad móvil y estado.

                    <p>

                        Si existen, también mostrará consumo,

                        importe, ticket, factura o anulación.

                    </p>

                `)

            )}

        </div>
        ${panel(

            "Vales disponibles",

            `<div id="valesDisponibles"></div>`

        )}

    `);
    const form = $("#formPdf");
    form.addEventListener("submit", async event => {

        event.preventDefault();
        const codigo = $("#codigoVale").value.trim();

        const resultado = $("#resultado");

        const boton = form.querySelector('[type="submit"]');
        boton.disabled = true;

        boton.textContent = "Generando PDF...";
        try {

            const respuesta = await fetch(

                `${API}/${encodeURIComponent(codigo)}/pdf`,

                { headers: { Accept: "application/pdf" } }

            );
            if (!respuesta.ok) {

                const datos = await respuesta.json().catch(() => ({}));

                throw new Error(

                    datos.mensaje || "No se pudo generar el PDF"

                );

            }
            const blob = await respuesta.blob();

            const url = URL.createObjectURL(blob);

            const enlace = document.createElement("a");
            enlace.href = url;

            enlace.download = `Vale_Combustible_${codigo}.pdf`;

            document.body.appendChild(enlace);

            enlace.click();

            enlace.remove();
            setTimeout(() => URL.revokeObjectURL(url), 3000);
            resultado.className = "result visible";

            resultado.innerHTML = `

                <h3>✓ Documento generado</h3>

                <p>PDF del vale ${escapeHTML(codigo)} descargado.</p>

            `;
        } catch (error) {

            resultado.className = "result visible error";

            resultado.textContent = error.message;
        } finally {

            boton.disabled = false;

            boton.textContent = "▧ Descargar PDF";

        }

    });
    cargarTablaVales("valesDisponibles");

}
// --------------------------------------------------

// SERVICIO 7 - CONSULTAR GASTOS

// --------------------------------------------------
function gastos() {

    descripcion(

        "Análisis de consumo real por año, mes y suministro."

    );
    contenido(`

        ${panel(

            "Filtros de consulta",

            formulario(

                "formGastos",

                [

                    campo("Año", "anio", {

                        tipo: "number",

                        valor: new Date().getFullYear(),

                        min: 2000,

                        max: 2100,

                        step: 1

                    }),

                    campo("Mes (opcional)", "mes", {

                        tipo: "number",

                        obligatorio: false,

                        min: 1,

                        max: 12,

                        step: 1,

                        placeholder: "1 - 12"

                    })

                ],

                "▥ Consultar gastos"

            ),

            "Servicio 07 — Estadísticas de consumo"

        )}
        <div id="indicadores" class="stats"></div>
        ${panel(

            "Gastos por suministro",

            `<div id="tablaSuministros"></div>`

        )}
        <div class="grid-2">

            ${panel(

                "Gráfico de gasto mensual",

                `<div id="graficoGastos"></div>`

            )}
            ${panel(

                "Desglose mensual",

                `<div id="tablaMeses"></div>`

            )}

        </div>

    `);
    async function consultar() {

        const anio = Number($("#anio").value);

        const mes = $("#mes").value;
        const filtro = mes

            ? `?mes=${Number(mes)}`

            : "";
        const [anual, mensual, suministros] =

            await Promise.all([

                api(`/consultas/gastos/anual/${anio}`),

                api(`/consultas/gastos/mensual/${anio}`),

                api(`/consultas/gastos/suministros/${anio}${filtro}`)

            ]);
        const total = suministros.reduce(

            (s, x) => s + Number(x.importeTotal || 0), 0

        );
        const galones = suministros.reduce(

            (s, x) => s + Number(x.galonesConsumidos || 0), 0

        );
        const cantidad = suministros.reduce(

            (s, x) => s + Number(x.cantidadVales || 0), 0

        );
        $("#indicadores").innerHTML = [

            estadistica("Gasto seleccionado", moneda(total)),

            estadistica("Galones consumidos", numero(galones)),

            estadistica("Vales usados", cantidad),

            estadistica("Gasto anual", moneda(anual.importeTotal))

        ].join("");
        $("#tablaSuministros").innerHTML = tabla(

            ["Suministro", "Vales", "Galones", "Gasto"],

            suministros.map(x => `

                <tr>

                    <td>${escapeHTML(x.idSuministro)}</td>

                    <td>${x.cantidadVales}</td>

                    <td>${numero(x.galonesConsumidos)}</td>

                    <td>${moneda(x.importeTotal)}</td>

                </tr>

            `).join("")

        );
        const meses = mes

            ? mensual.filter(x => x.mes === Number(mes))

            : mensual;
        $("#tablaMeses").innerHTML = tabla(

            ["Mes", "Vales", "Galones", "Importe"],

            meses.map(x => `

                <tr>

                    <td>${x.mes}</td>

                    <td>${x.cantidadVales}</td>

                    <td>${numero(x.galonesConsumidos)}</td>

                    <td>${moneda(x.importeTotal)}</td>

                </tr>

            `).join("")

        );
        const maximo = Math.max(

            1,

            ...mensual.map(x => Number(x.importeTotal))

        );
        $("#graficoGastos").innerHTML = `

            <div class="chart">

                ${Array.from({ length: 12 }, (_, i) => {

                    const valor = Number(

                        mensual.find(x => x.mes === i + 1)

                            ?.importeTotal || 0

                    );
                    const alto = Math.max(

                        3,

                        (valor / maximo) * 170

                    );
                    return `

                        <div class="chart-col">

                            <div class="chart-bar"

                                 title="${moneda(valor)}"

                                 style="height:${alto}px"></div>

                            <span>${i + 1}</span>

                        </div>

                    `;

                }).join("")}

            </div>

        `;

    }
    $("#formGastos").addEventListener("submit", async event => {

        event.preventDefault();
        try {

            await consultar();

            $("#resultado").className = "result";

        } catch (error) {

            $("#resultado").className = "result visible error";

            $("#resultado").textContent = error.message;

        }

    });
    consultar().catch(error => {

        $("#resultado").className = "result visible error";

        $("#resultado").textContent = error.message;

    });

}
// --------------------------------------------------

// TABLA REUTILIZABLE DE VALES

// --------------------------------------------------
async function cargarTablaVales(id, estadosPermitidos = null) {

    const elemento = document.getElementById(id);
    if (!elemento) return;
    try {

        let vales = await consultarVales();
        if (estadosPermitidos) {

            vales = vales.filter(v =>

                estadosPermitidos.includes(v.estadoVale)

            );

        }
        elemento.innerHTML = tabla(

            ["Código", "Estado", "Proveedor", "Galones", "Importe"],

            vales.map(filaVale).join("")

        );
    } catch (error) {

        elemento.innerHTML = avisoError(error.message);

    }

}
// --------------------------------------------------

// INICIALIZAR PÁGINA ACTUAL

// --------------------------------------------------
const pantallas = {

    dashboard,

    registrar,

    autorizar,

    atencion,

    facturas,

    anular,

    pdf,

    gastos

};
if (pantallas[pagina]) {

    Promise.resolve()

        .then(() => pantallas[pagina]())

        .catch(mostrarErrorPrincipal);

}
