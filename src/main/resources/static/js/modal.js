// Logística360: diálogos accesibles y notificaciones personalizadas.
// Sin librerías externas. Este módulo carga su CSS automáticamente.
const css = "/css/modal.css";
if (!document.querySelector('link[data-logistica-modal]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = css;
    link.dataset.logisticaModal = "true";
    document.head.appendChild(link);
}

export function confirmarAccion({
    titulo = "Confirmar operación",
    mensaje = "¿Deseas continuar?",
    detalle = "",
    confirmar = "Confirmar",
    tipo = "info"
} = {}) {
    return new Promise(resolve => {
        const overlay = document.createElement("div");
        overlay.className = "lg-modal-overlay";
        const modal = document.createElement("section");
        modal.className = "lg-modal";
        modal.setAttribute("role", "alertdialog");
        modal.setAttribute("aria-modal", "true");
        const titleId = "lg-modal-title";
        const descId = "lg-modal-message";
        modal.setAttribute("aria-labelledby", titleId);
        modal.setAttribute("aria-describedby", descId);
        const top = document.createElement("div");
        top.className = "lg-modal-top";
        const symbol = document.createElement("div");
        symbol.className = `lg-modal-symbol ${tipo === "danger" ? "danger" : "info"}`;
        symbol.textContent = tipo === "danger" ? "!" : "✓";
        const heading = document.createElement("h2");
        heading.id = titleId;
        heading.textContent = titulo;
        top.append(symbol, heading);
        const message = document.createElement("p");
        message.id = descId;
        message.textContent = mensaje;
        modal.append(top, message);
        if (detalle) {
            const d = document.createElement("div");
            d.className = "lg-modal-detail";
            d.textContent = detalle;
            modal.appendChild(d);
        }
        const buttons = document.createElement("div");
        buttons.className = "lg-modal-actions";
        const cancel = document.createElement("button");
        cancel.type = "button";
        cancel.className = "lg-modal-btn cancel";
        cancel.textContent = "Cancelar";
        const accept = document.createElement("button");
        accept.type = "button";
        accept.className = `lg-modal-btn accept ${tipo === "danger" ? "danger" : ""}`;
        accept.textContent = confirmar;
        buttons.append(cancel, accept);
        modal.appendChild(buttons);
        overlay.appendChild(modal);
        const previous = document.activeElement;
        let done = false;
        function finish(result) {
            if (done) return;
            done = true;
            document.removeEventListener("keydown", keydown);
            overlay.remove();
            if (previous?.isConnected) previous.focus();
            resolve(result);
        }
        function keydown(e) {
            if (e.key === "Escape") { e.preventDefault(); finish(false); }
            if (e.key === "Tab") {
                const target = document.activeElement === cancel ? accept : cancel;
                e.preventDefault(); target.focus();
            }
        }
        cancel.addEventListener("click", () => finish(false));
        accept.addEventListener("click", () => finish(true));
        overlay.addEventListener("click", e => {
            if (e.target === overlay) finish(false);
        });
        document.addEventListener("keydown", keydown);
        document.body.appendChild(overlay);
        cancel.focus();
    });
}

export function notificar(mensaje, tipo = "success") {
    let container = document.getElementById("lg-toast-list");
    if (!container) {
        container = document.createElement("div");
        container.id = "lg-toast-list";
        container.setAttribute("aria-live", "polite");
        document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = `lg-toast ${tipo === "error" ? "error" : "success"}`;
    const icon = document.createElement("span");
    icon.className = "lg-toast-icon";
    icon.textContent = tipo === "error" ? "!" : "✓";
    const label = document.createElement("span");
    label.textContent = mensaje;
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "×";
    close.setAttribute("aria-label", "Cerrar notificación");
    close.addEventListener("click", () => toast.remove());
    toast.append(icon, label, close);
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 5500);
}
