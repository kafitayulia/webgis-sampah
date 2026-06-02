import { useState } from "react";
import { supabase } from "../lib/supabase";
import { useNavigate, Link } from "react-router-dom";
import "../App.css";

export default function Register() {
  const [form, setForm] = useState({ nama: "", email: "", password: "", role: "warga" });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async () => {
    if (!form.nama || !form.email || !form.password) {
      alert("Semua field harus diisi");
      return;
    }

    if (form.password.length < 6) {
      alert("Password minimal 6 karakter");
      return;
    }

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({ 
      email: form.email, 
      password: form.password 
    });

    if (error) {
      alert("Error registrasi: " + error.message);
      setLoading(false);
      return;
    }

    const { error: pError } = await supabase
      .from("profiles")
      .insert([{ id: data.user.id, nama: form.nama, role: form.role }]);

    setLoading(false);

    if (pError) {
      alert("Gagal menyimpan profil: " + pError.message);
      return;
    }

    alert("Registrasi berhasil! Silakan login.");
    navigate("/login");
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") handleRegister();
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Daftar Akun</h1>

        <div className="form-group">
          <label htmlFor="nama">Nama Lengkap</label>
          <input
            id="nama"
            type="text"
            placeholder="masukkan nama lengkap anda"
            value={form.nama}
            onChange={(e) => setForm({ ...form, nama: e.target.value })}
            onKeyPress={handleKeyPress}
          />
        </div>

        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            placeholder="masukkan email anda"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            onKeyPress={handleKeyPress}
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="minimal 6 karakter"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            onKeyPress={handleKeyPress}
          />
        </div>

        <div className="form-group">
          <label htmlFor="role">Tipe Pengguna</label>
          <select
            id="role"
            className="role-select"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            <option value="warga">Warga</option>
            <option value="transporter">Transporter</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <button 
          className="auth-button" 
          onClick={handleRegister}
          disabled={loading}
        >
          {loading ? "Sedang Mendaftar..." : "Daftar"}
        </button>

        <div className="auth-footer">
          <p>Sudah punya akun? <Link to="/login">Login di sini</Link></p>
        </div>
      </div>
    </div>
  );
}
