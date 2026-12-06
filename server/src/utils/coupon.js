// Returns the discount amount for a subtotal, or throws Error(message) if the coupon can't be used
module.exports = function calcDiscount(c, subtotal) {
  if (!c.active) throw new Error('Coupon is not active');
  if (c.expires_at && new Date(c.expires_at) < new Date()) throw new Error('Coupon has expired');
  if (subtotal < c.min_order) throw new Error(`Minimum order of ₹${c.min_order} required`);
  let d = c.type === 'percent' ? (subtotal * c.value) / 100 : c.value;
  if (c.type === 'percent' && c.max_discount > 0) d = Math.min(d, c.max_discount);
  return Math.round(Math.min(d, subtotal));
};
