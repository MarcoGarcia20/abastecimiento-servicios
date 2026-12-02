import * as XLSX from 'xlsx'

export interface HojaExcel {
  nombre: string
  filas: Array<Record<string, string | number | null | undefined>>
}

/**
 * Genera y descarga un libro Excel (.xlsx) real con ajuste automático de ancho de columnas.
 */
export function exportarExcel(nombreArchivo: string, hojas: HojaExcel[]) {
  const wb = XLSX.utils.book_new()

  for (const hoja of hojas) {
    const safeRows = hoja.filas.length > 0 ? hoja.filas : [{ Mensaje: 'Sin registros para exportar' }]
    const ws = XLSX.utils.json_to_sheet(safeRows)

    const keys = Object.keys(safeRows[0])
    ws['!cols'] = keys.map((k) => {
      const maxLen = Math.max(
        k.length,
        ...safeRows.map((row) => String(row[k] ?? '').length),
      )
      return { wch: Math.min(42, Math.max(12, maxLen + 3)) }
    })

    XLSX.utils.book_append_sheet(wb, ws, hoja.nombre.slice(0, 31))
  }

  const finalName = nombreArchivo.endsWith('.xlsx') ? nombreArchivo : `${nombreArchivo}.xlsx`
  XLSX.writeFile(wb, finalName)
}
