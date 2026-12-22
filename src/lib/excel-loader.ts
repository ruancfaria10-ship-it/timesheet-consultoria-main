// src/lib/excel-loader.ts
// Carregamento sob demanda (lazy import) das bibliotecas de planilha Excel.

/**
 * Carrega sob demanda `exceljs` e `file-saver` apenas quando o usuário clica
 * em exportar ou importar uma planilha `.xlsx`.
 *
 * Isso evita que mais de 1 MB de código entre no bundle inicial do navegador
 * e reduz drasticamente o tamanho do Worker SSR na Cloudflare.
 */
export async function loadExcelTools() {
  const [{ default: ExcelJS }, { saveAs }] = await Promise.all([
    import('exceljs'),
    import('file-saver'),
  ])
  return { ExcelJS, saveAs }
}
