const supabase = require('../db/database');

exports.getAll = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*');

    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  const { name, description, price, stock, category, image_url } = req.body;

  if (!name || price === undefined || stock === undefined) {
    return res.status(400).json({ error: 'Nombre, precio y stock son requeridos' });
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .insert([{ name, description, price, stock, category, image_url }])
      .select();

    if (error) return res.status(500).json({ error: error.message });
    res.status(201).json({ id: data[0].id, message: 'Producto añadido correctamente' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  const { id } = req.params;
  const { name, description, price, stock, category, image_url } = req.body;

  try {
    const { error } = await supabase
      .from('products')
      .update({ name, description, price, stock, category, image_url })
      .eq('id', id);

    if (error) return res.status(500).json({ error: error.message });
    res.json({ message: 'Producto actualizado correctamente' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.delete = async (req, res) => {
  const { id } = req.params;
  try {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id);

    if (error) return res.status(500).json({ error: error.message });
    res.json({ message: 'Producto eliminado correctamente' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
