const AppError = require('./AppError');

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || ''));

// rules: { field: { required, type: 'string'|'number'|'email', min, max, minLen, maxLen, label } }
function validate(body, rules) {
  const errors = [];
  for (const [field, r] of Object.entries(rules)) {
    const label = r.label || field;
    let v = body[field];
    if (typeof v === 'string') v = v.trim();
    const empty = v === undefined || v === null || v === '';
    if (empty) {
      if (r.required) errors.push(`${label} is required`);
      continue;
    }
    if (r.type === 'email' && !isEmail(v)) errors.push(`${label} must be a valid email`);
    if (r.type === 'number') {
      const n = Number(v);
      if (Number.isNaN(n)) { errors.push(`${label} must be a number`); continue; }
      if (r.min !== undefined && n < r.min) errors.push(`${label} must be at least ${r.min}`);
      if (r.max !== undefined && n > r.max) errors.push(`${label} must be at most ${r.max}`);
    }
    if (typeof v === 'string') {
      if (r.minLen && v.length < r.minLen) errors.push(`${label} must be at least ${r.minLen} characters`);
      if (r.maxLen && v.length > r.maxLen) errors.push(`${label} must be at most ${r.maxLen} characters`);
    }
  }
  if (errors.length) throw new AppError(errors.join('. '), 400);
}
module.exports = validate;
