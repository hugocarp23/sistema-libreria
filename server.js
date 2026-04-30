const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const db = require('./db/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Importar controladores
const authController = require('./controllers/auth');
const productController = require('./controllers/products');
const salesController = require('./controllers/sales');

// Rutas API
app.get('/api/status', (req, res) => {
  res.json({ status: 'Servidor funcionando correctamente' });
});

app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);

app.get('/api/products', productController.getAll);
app.post('/api/products', productController.create);
app.put('/api/products/:id', productController.update);
app.delete('/api/products/:id', productController.delete);

app.post('/api/sales', salesController.createSale);
app.get('/api/reports', salesController.getReports);

// Iniciar servidor
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor de la librería corriendo en el puerto ${PORT}`);
});
