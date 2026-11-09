
export const API = "/api/vales";

export const $ = (selector) =>
    document.querySelector(selector);

export const escapeHTML = (value) =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

export const moneda = (value) =>
    new Intl.NumberFormat("es-PE", {
        style: "currency",
        currency: "PEN"
    }).format(Number(value || 0));

export const numero = (value) =>
    Number(value || 0).toFixed(2);

export const fecha = (value) =>
    value
        ? String(value).replace("T", " ").slice(0, 19)
        : "No registrada";

export const estados = {
    0: "Emitido",
    1: "Autorizado",
    2: "Consumido",
    3: "Usado",
    4: "Anulado"
};

export function estadoHTML(estado) {
    const n = Number(estado);

    return `
        <span class="status s${n}">
            ${escapeHTML(estados[n] || "Desconocido")}
        </span>
    `;
}

const menu = [
    ["dashboard", "/", "▦", "Panel principal"],
    ["registrar", "/pages/registrar.html", "＋", "Registrar vale"],
    ["autorizar", "/pages/autorizar.html", "✓", "Autorizar vale"],
    ["atencion", "/pages/atencion.html", "◈", "Registrar atención"],
    ["facturas", "/pages/facturas.html", "▤", "Asociar factura"],
    ["anular", "/pages/anular.html", "⊗", "Anular vale"],
    ["pdf", "/pages/pdf.html", "▧", "Generar PDF"],
    ["gastos", "/pages/gastos.html", "▥", "Consultar gastos"]
];

export const pagina = document.body.dataset.page || "dashboard";

export function construirLayout() {
    const actual = menu.find(x => x[0] === pagina) || menu[0];

    const links = menu.map(([id, url, icono, titulo]) => `
        <a href="${url}" class="${pagina === id ? "active" : ""}">
            <span class="symbol">${icono}</span>
            <span>${titulo}</span>
        </a>
    `).join("");

    $("#app").innerHTML = `
        <div class="layout">
            <aside class="sidebar" id="sidebar">
                <div class="brand">
                    <div class="brand-logo">◈</div>
                    <div>
                        <h2>Logística<span>360</span></h2>
                        <small>GESTIÓN DE COMBUSTIBLE</small>
                    </div>
                </div>

                <div class="nav-label">NAVEGACIÓN</div>

                <nav class="menu">
                    ${links}
                </nav>

                <div class="sidebar-footer">
                    <span class="online-dot"></span>
                    Sistema de servicios SOA
                    <div>Spring Boot · PostgreSQL</div>
                    <div>Proyecto académico</div>
                </div>
            </aside>

            <main class="main">
                <header class="topbar">
                    <div style="display:flex;align-items:center;gap:12px">
                        <button class="mobile-menu" id="menuBtn">
                            ☰
                        </button>
                        <div class="breadcrumb">
                            Sistema de vales /
                            <strong>${actual[3]}</strong>
                        </div>
                    </div>

                    <div class="top-right">
                        <span class="api-chip">● API LOCAL</span>
                        <div class="avatar">SOA</div>
                    </div>
                </header>

                <div class="content">
                    <div class="heading">
                        <div>
                            <div class="eyebrow">
                                Sistema de abastecimiento
                            </div>
                            <h1>${actual[3]}</h1>
                            <p class="subtitle" id="subtitle">
                                Gestión de vales de combustible
                            </p>
                        </div>

                        <span class="service-chip">
                            SPRING BOOT · REST API
                        </span>
                    </div>

                    <div id="page-content"></div>

                    <div class="footer">
                        Logística360 · Sistema de Gestión de Vales
                    </div>
                </div>
            </main>
        </div>
    `;

    $("#menuBtn").addEventListener("click", () => {
        $("#sidebar").classList.toggle("open");
    });
}

export function descripcion(texto) {
    $("#subtitle").textContent = texto;
}

export function contenido(html) {
    $("#page-content").innerHTML = html;
}

export function panel(titulo, cuerpo, descripcion = "") {
    return `
        <section class="panel">
            <div class="panel-header">
                <div>
                    <h3>${escapeHTML(titulo)}</h3>
                    ${descripcion
                        ? `<p>${escapeHTML(descripcion)}</p>`
                        : ""}
                </div>
            </div>
            <div class="panel-body">
                ${cuerpo}
            </div>
        </section>
    `;
}

export function campo(etiqueta, nombre, opciones = {}) {
    const {
        tipo = "text",
        obligatorio = true,
        valor = "",
        placeholder = "",
        ancho = false,
        min = "",
        max = "",
        step = "",
        maxlength = ""
    } = opciones;

    const atributos = [
        obligatorio ? "required" : "",
        min !== "" ? `min="${min}"` : "",
        max !== "" ? `max="${max}"` : "",
        step !== "" ? `step="${step}"` : "",
        maxlength !== "" ? `maxlength="${maxlength}"` : ""
    ].join(" ");

    const control = tipo === "textarea"
        ? `<textarea name="${nombre}" id="${nombre}"
             placeholder="${escapeHTML(placeholder)}"
             ${obligatorio ? "required" : ""}></textarea>`
        : `<input type="${tipo}" name="${nombre}" id="${nombre}"
             value="${escapeHTML(valor)}"
             placeholder="${escapeHTML(placeholder)}"
             ${atributos}>`;

    return `
        <div class="field ${ancho ? "full" : ""}">
            <label for="${nombre}">
                ${escapeHTML(etiqueta)}
                ${obligatorio ? '<span class="required">*</span>' : ""}
            </label>
            ${control}
        </div>
    `;
}

export function formulario(id, campos, boton, peligro = false) {
    return `
        <form id="${id}">
            <div class="form-grid">
                ${campos.join("")}
            </div>

            <div class="actions">
                <button type="submit"
                    class="btn ${peligro ? "btn-danger" : "btn-primary"}">
                    ${boton}
                </button>
                <button type="reset" class="btn btn-secondary">
                    Limpiar
                </button>
            </div>

            <div id="resultado" class="result" role="status"></div>
        </form>
    `;
}

export async function api(ruta, opciones = {}) {
    let respuesta;

    try {
        respuesta = await fetch(API + ruta, {
            ...opciones,
            headers: {
                Accept: "application/json",
                ...(opciones.body
                    ? { "Content-Type": "application/json" }
                    : {}),
                ...opciones.headers
            }
        });
    } catch {
        throw new Error(
            "No se pudo conectar con Spring Boot. " +
            "Verifica que el servidor esté encendido."
        );
    }

    const tipo = respuesta.headers.get("content-type") || "";

    let datos;

    if (tipo.includes("json")) {
        datos = await respuesta.json();
    } else {
        datos = await respuesta.text();
    }

    if (!respuesta.ok) {
        const errores = datos?.erroresValidacion
            ? Object.values(datos.erroresValidacion).join(". ")
            : "";

        throw new Error(
            [datos?.mensaje || `Error HTTP ${respuesta.status}`, errores]
                .filter(Boolean)
                .join(" — ")
        );
    }

    return datos;
}

export function mostrarResultado(datos, error = false) {
    const caja = $("#resultado");
    if (!caja) return;

    caja.className = `result visible ${error ? "error" : ""}`;

    if (error) {
        caja.innerHTML = `
            <h3>No se pudo completar la operación</h3>
            <p>${escapeHTML(datos.message || datos)}</p>
        `;
        return;
    }

    const propiedades = Object.entries(datos).filter(
        ([clave]) => clave !== "vales"
    );

    caja.innerHTML = `
        <h3>✓ Operación procesada</h3>
        <div class="result-grid">
            ${propiedades.map(([clave, valor]) => `
                <div>
                    <small>${escapeHTML(clave)}</small>
                    <strong>${escapeHTML(
                        typeof valor === "object" && valor !== null
                            ? JSON.stringify(valor)
                            : valor
                    )}</strong>
                </div>
            `).join("")}
        </div>
    `;
}

export function activarFormulario(id, ejecutar) {
    const form = document.getElementById(id);
    if (!form) return;

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const boton = form.querySelector('[type="submit"]');
        const textoAnterior = boton.textContent;

        boton.disabled = true;
        boton.textContent = "Procesando...";

        try {
            const valores = Object.fromEntries(
                new FormData(form).entries()
            );

            const datos = await ejecutar(valores);
            mostrarResultado(datos);

        } catch (error) {
            mostrarResultado(error, true);

        } finally {
            boton.disabled = false;
            boton.textContent = textoAnterior;
        }
    });
}

export function tabla(encabezados, filas) {
    return `
        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        ${encabezados.map(t =>
                            `<th>${escapeHTML(t)}</th>`
                        ).join("")}
                    </tr>
                </thead>
                <tbody>
                    ${filas || `<tr>
                        <td colspan="${encabezados.length}"
                            class="empty">Sin registros</td>
                    </tr>`}
                </tbody>
            </table>
        </div>
    `;
}

construirLayout();
