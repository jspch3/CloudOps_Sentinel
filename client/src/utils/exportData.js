/**
 * Escapes a single CSV cell value per RFC 4180.
 * Quotes cells containing commas, double quotes, or line breaks, and doubles internal quotes.
 */
export const escapeCsvCell = (value) => {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
};

/**
 * Converts an array of rows and column definitions into a CSV string.
 * Each column entry is `{ header: string, accessor: (row) => any }`.
 */
export const toCsvString = (rows = [], columns = []) => {
  if (!Array.isArray(columns) || columns.length === 0) return '';
  const headerLine = columns.map((col) => escapeCsvCell(col.header)).join(',');
  const dataLines = (Array.isArray(rows) ? rows : []).map((row) =>
    columns.map((col) => escapeCsvCell(col.accessor(row))).join(',')
  );
  return [headerLine, ...dataLines].join('\r\n');
};

const triggerDownload = (content, filename, mimeType) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const exportToCsv = (rows, columns, filename = 'export.csv') => {
  const csvContent = toCsvString(rows, columns);
  triggerDownload(csvContent, filename, 'text/csv;charset=utf-8;');
};

export const exportToJson = (data, filename = 'export.json') => {
  const jsonContent = JSON.stringify(data, null, 2);
  triggerDownload(jsonContent, filename, 'application/json;charset=utf-8;');
};
