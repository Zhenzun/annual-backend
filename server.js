const express = require('express');
const cors = require('cors');
const fs = require('fs'); // Modul untuk membaca file
const app = express();
const PORT = 3000; // Port untuk server backend
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const JWT_SECRET = '301004';

// Middleware
app.use(cors()); // Agar bisa diakses dari domain lain (Vue app)
app.use(express.json()); // Agar bisa membaca body request format JSON

const dbPath = './db.json';

// Fungsi untuk membaca data dari db.json
const readDB = () => {
    const data = fs.readFileSync(dbPath, 'utf-8');
    return JSON.parse(data);
};

// Fungsi untuk menulis data ke db.json
const writeDB = (data) => {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
};

// POST: Register pengguna baru
app.post('/api/auth/register', (req, res) => {
    const db = readDB();
    const { name, email, password } = req.body;

    // Cek apakah email sudah terdaftar
    const userExists = db.users.find(user => user.email === email);
    if (userExists) {
        return res.status(400).json({ message: 'Email sudah terdaftar.' });
    }

    // Hash password
    const hashedPassword = bcrypt.hashSync(password, 10);

    const newUser = {
        id: Date.now(),
        name,
        email,
        password: hashedPassword,
    };

    db.users.push(newUser);
    writeDB(db);

    res.status(201).json({ message: 'Registrasi berhasil!' });
});

// POST: Login pengguna
app.post('/api/auth/login', (req, res) => {
    const db = readDB();
    const { email, password } = req.body;

    // Cari pengguna berdasarkan email
    const user = db.users.find(user => user.email === email);
    if (!user) {
        return res.status(400).json({ message: 'Email atau password salah.' });
    }

    // Cek password
    const isPasswordValid = bcrypt.compareSync(password, user.password);
    if (!isPasswordValid) {
        return res.status(400).json({ message: 'Email atau password salah.' });
    }

    // Buat token JWT
    const token = jwt.sign({ id: user.id, name: user.name }, JWT_SECRET, {
        expiresIn: '1h' // Token akan hangus dalam 1 jam
    });

    res.status(200).json({ token });
});
// --- ROUTES / ENDPOINTS ---

// GET: Mendapatkan semua data aset
app.get('/api/assets', (req, res) => {
    const db = readDB();
    res.json(db.assets);
});

// POST: Menambahkan aset baru
app.post('/api/assets', (req, res) => {
    const db = readDB();
    const { nama, kategori, status, peminjamId } = req.body;
    let peminjam = null;

    if (peminjamId) {
        const karyawanPeminjam = db.karyawan.find(k => k.id === peminjamId);
        if (karyawanPeminjam) {
            peminjam = { id: karyawanPeminjam.id, nama: karyawanPeminjam.nama };
        }
    }
    
    const newAsset = {
        id: Date.now(),
        nama,
        kategori,
        status,
        peminjam,
    };

    db.assets.push(newAsset);
    writeDB(db);
    res.status(201).json(newAsset);
});

// DELETE: Menghapus aset berdasarkan ID
app.delete('/api/assets/:id', (req, res) => {
    const db = readDB();
    const assetId = parseInt(req.params.id);
    db.assets = db.assets.filter(asset => asset.id !== assetId);
    writeDB(db);
    res.status(200).json({ message: 'Aset berhasil dihapus' });
});

// PUT: Memperbarui aset berdasarkan ID
app.put('/api/assets/:id', (req, res) => {
    const db = readDB();
    const assetId = parseInt(req.params.id);
    const assetIndex = db.assets.findIndex(asset => asset.id === assetId);

    if (assetIndex === -1) {
        return res.status(404).json({ message: 'Aset tidak ditemukan' });
    }

    const { nama, kategori, status, peminjamId } = req.body;
    let peminjam = null;

    if (peminjamId) {
        const karyawanPeminjam = db.karyawan.find(k => k.id === peminjamId);
        if (karyawanPeminjam) {
            peminjam = { id: karyawanPeminjam.id, nama: karyawanPeminjam.nama };
        }
    }

    const updatedAsset = { 
        ...db.assets[assetIndex], 
        nama, 
        kategori, 
        status, 
        peminjam 
    };
    db.assets[assetIndex] = updatedAsset;
    
    writeDB(db);
    res.status(200).json(updatedAsset);
});

// GET: Mendapatkan semua data karyawan
app.get('/api/karyawan', (req, res) => {
    const db = readDB();
    res.json(db.karyawan);
});

// POST: Menambahkan karyawan baru
app.post('/api/karyawan', (req, res) => {
    const db = readDB();
    const newKaryawan = {
        id: Date.now(),
        ...req.body,
    };
    db.karyawan.push(newKaryawan);
    writeDB(db);
    res.status(201).json(newKaryawan);
});

// PUT: Memperbarui karyawan berdasarkan ID
app.put('/api/karyawan/:id', (req, res) => {
    const db = readDB();
    const karyawanId = parseInt(req.params.id);
    const karyawanIndex = db.karyawan.findIndex(k => k.id === karyawanId);

    if (karyawanIndex === -1) {
        return res.status(404).json({ message: 'Karyawan tidak ditemukan' });
    }

    const updatedKaryawan = { ...db.karyawan[karyawanIndex], ...req.body };
    db.karyawan[karyawanIndex] = updatedKaryawan;
    
    writeDB(db);
    res.status(200).json(updatedKaryawan);
});

// DELETE: Menghapus karyawan berdasarkan ID
app.delete('/api/karyawan/:id', (req, res) => {
    const db = readDB();
    const karyawanId = parseInt(req.params.id);
    db.karyawan = db.karyawan.filter(k => k.id !== karyawanId);
    writeDB(db);
    res.status(200).json({ message: 'Karyawan berhasil dihapus' });
});



// Menjalankan server
app.listen(PORT, () => {
    console.log(`Server backend berjalan di http://localhost:${PORT}`);
});