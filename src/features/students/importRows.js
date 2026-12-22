// Rows of the checked Excel file: { row, errors: { column: CODE }, data }.
export const isReady = (r) => !Object.keys(r.errors).length;

// What the import endpoint takes (the class name is only for the screen).
export const toImport = ({ data: { className: _name, ...child } }) => child;

export const chunks = (rows, size = 200) => Array.from({ length: Math.ceil(rows.length / size) }, (_, i) => rows.slice(i * size, (i + 1) * size));
