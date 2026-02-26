const express = require('express');
const cors = require('cors');
const axios = require('axios');
const mongoose = require('mongoose'); // NUEVO: Importamos Mongoose
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// --- NUEVO: CONEXIÓN A MONGODB ---
console.log('🔄 Intentando conectar a MongoDB...');
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Conectado Exitosamente'))
  .catch(err => console.error('❌ Error conectando a MongoDB:', err));

// NUEVO: Esquema para guardar tokens en la BD
const DeviceTokenSchema = new mongoose.Schema({
  token: { type: String, required: true, unique: true }
});
const DeviceToken = mongoose.model('DeviceToken', DeviceTokenSchema);

// --- RUTAS ---

// Ruta para registrar un dispositivo
app.post('/api/register-device', async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: 'Token requerido' });

  try {
    // Guardar o actualizar en MongoDB
    await DeviceToken.findOneAndUpdate({ token }, { token }, { upsert: true, new: true });
    const count = await DeviceToken.countDocuments();
    console.log(`✅ Token guardado en BD. Total: ${count}`);
    res.json({ success: true, message: 'Dispositivo registrado en BD', totalDevices: count });
  } catch (error) {
    console.error('Error guardando token:', error);
    res.status(500).json({ error: 'Error interno' });
  }
});

// Ruta para enviar notificaciones
app.post('/api/send-notification', async (req, res) => {
  const { title, body, password } = req.body;

  if (password !== 'maximus2026') return res.status(401).json({ error: 'Contraseña incorrecta' });
  if (!title || !body) return res.status(400).json({ error: 'Título y mensaje requeridos' });

  try {
    // Buscar tokens en MongoDB
    const tokensDB = await DeviceToken.find({});
    const tokensArray = tokensDB.map(t => t.token);

    if (tokensArray.length === 0) return res.status(400).json({ error: 'No hay dispositivos en BD' });

    console.log(`📢 Enviando a ${tokensArray.length} dispositivos...`);

    const messages = tokensArray.map(token => ({
      to: token,
      sound: 'default',
      title: title,
      body: body,
      priority: 'high',
    }));

    // Enviar a Expo
    const response = await axios.post('https://exp.host/--/api/v2/push/send', messages, {
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
    });

    // Limpiar tokens inválidos
    let failedCount = 0;
    if (response.data?.data) {
        for (let i = 0; i < response.data.data.length; i++) {
            if (response.data.data[i].status === 'error') {
                await DeviceToken.deleteOne({ token: tokensArray[i] });
                failedCount++;
            }
        }
    }

    res.json({ success: true, sentTo: tokensArray.length - failedCount, failed: failedCount });
  } catch (error) {
    console.error('❌ Error enviando:', error.message);
    res.status(500).json({ error: 'Error enviando notificación' });
  }
});

// Ruta de estadísticas
app.get('/api/stats', async (req, res) => {
  const count = await DeviceToken.countDocuments();
  res.json({ registeredDevices: count });
});

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' 
  });
});

app.listen(PORT, () => console.log(`🚀 Servidor iniciado en puerto ${PORT}`));
