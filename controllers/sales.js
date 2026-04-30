const supabase = require('../db/database');

exports.createSale = async (req, res) => {
  const { user_id, items, total_amount } = req.body;
  
  console.log('--- NUEVA VENTA ---');
  console.log('Cuerpo recibido:', JSON.stringify(req.body));
  console.log('User ID recibido:', user_id, 'Tipo:', typeof user_id);

  const numericUserId = parseInt(user_id);

  if (!user_id || isNaN(numericUserId)) {
    console.error('Error: ID de usuario inválido o ausente');
    return res.status(400).json({ error: 'El ID de usuario es obligatorio y debe ser un número válido.' });
  }

  if (!items || items.length === 0) {
    return res.status(400).json({ error: 'La venta debe tener al menos un producto' });
  }

  try {
    // 1. Insertar la venta principal
    const { data: saleData, error: saleError } = await supabase
      .from('sales')
      .insert([{ user_id, total_amount }])
      .select()
      .single();

    if (saleError) {
      console.error('Error al insertar venta:', saleError);
      return res.status(500).json({ 
        error: 'No se pudo registrar la venta. Verifica que el usuario y los productos existan.',
        details: saleError.message 
      });
    }

    const saleId = saleData.id;

    // 2. Insertar los ítems de la venta y actualizar stock
    for (const item of items) {
      const productId = item.product_id || item.id; // Soporte para ambos nombres
      
      if (!productId) {
        console.error('Error: Producto sin ID encontrado en el carrito:', item);
        continue;
      }

      const { error: itemError } = await supabase
        .from('sale_items')
        .insert([{
          sale_id: saleId,
          product_id: productId,
          quantity: item.quantity,
          unit_price: item.unit_price
        }]);

      if (itemError) {
        console.error(`Error insertando ítem (Producto ID: ${productId}):`, itemError.message);
      }

      // Actualizar stock
      const { data: product } = await supabase
        .from('products')
        .select('stock')
        .eq('id', productId)
        .single();

      if (product) {
        await supabase
          .from('products')
          .update({ stock: product.stock - item.quantity })
          .eq('id', productId);
      }
    }

    res.status(201).json({ saleId, message: 'Venta registrada con éxito' });
  } catch (err) {
    console.error('Error catastrófico en createSale:', err);
    res.status(500).json({ error: err.message });
  }
};

exports.getReports = async (req, res) => {
  try {
    // Obtener ventas con el nombre del vendedor e ÍTEMS (doble JOIN)
    const { data: sales, error: salesError } = await supabase
      .from('sales')
      .select(`
        id,
        total_amount,
        sale_date,
        users (
          id,
          username
        ),
        sale_items (
          quantity,
          products (
            name
          )
        )
      `)
      .order('sale_date', { ascending: false });

    if (salesError) {
      console.error('Error en reporte de ventas:', salesError);
      return res.status(500).json({ error: salesError.message });
    }

    // Mapear para que coincida con el formato anterior
    const formattedSales = sales.map(s => {
      // 1. Obtener el vendedor
      let sellerName = 'Sistema';
      if (s.users) {
        const user = Array.isArray(s.users) ? s.users[0] : s.users;
        sellerName = user ? (user.username || 'Sistema') : 'Sistema';
      }
      
      // 2. Formatear la lista de productos (ej: "2x Cuaderno, 1x Lápiz")
      let productsList = '';
      
      // Intentar obtener de s.sale_items
      const items = s.sale_items || s.sale_item || []; 
      const itemsArray = Array.isArray(items) ? items : [items];

      if (itemsArray.length > 0) {
        productsList = itemsArray.map(item => {
          if (!item) return null;
          const product = Array.isArray(item.products) ? item.products[0] : item.products;
          const productName = product ? product.name : 'Producto';
          return `${item.quantity || 1}x ${productName}`;
        }).filter(Boolean).join(', ');
      }
      
      return {
        id: s.id,
        total_amount: s.total_amount,
        sale_date: s.sale_date,
        seller: sellerName,
        products_detail: productsList || 'Venta general'
      };
    });

    console.log('REPORTE GENERADO: enviando', formattedSales.length, 'ventas');
    if (formattedSales.length > 0) {
      console.log('Ejemplo de venta mapeada:', JSON.stringify(formattedSales[0], null, 2));
    }

    // Obtener estadísticas básicas
    const { data: statsData, error: statsError } = await supabase
      .from('sales')
      .select('total_amount');

    if (statsError) return res.status(500).json({ error: statsError.message });

    const totalSales = statsData.reduce((acc, curr) => acc + curr.total_amount, 0);
    const totalOrders = statsData.length;

    // Obtener producto con menos stock
    const { data: lowStockProduct } = await supabase
      .from('products')
      .select('name')
      .order('stock', { ascending: true })
      .limit(1)
      .single();

    res.json({
      sales: formattedSales,
      stats: {
        total_sales: totalSales,
        total_orders: totalOrders,
        low_stock_product: lowStockProduct ? lowStockProduct.name : 'N/A'
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
