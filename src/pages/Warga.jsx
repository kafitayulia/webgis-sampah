import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import Map from "../components/Map";

export default function Warga() {
  const [warga, setWarga] = useState(null);
  const [lating, setLating] = useState(null);
  const [form, setForm] = useState({ nama: "", alamat: "", jenis: "", berat: "" });
  const [history, setHistory] = useState({ sampah: [], bayar: [], angkut: [] });
  const [activeTab, setActiveTab] = useState("profil");

  const refresh = async (id) => {
    const s = await supabase.from("sampah").select("*").eq("warga_id", id);
    const b = await supabase.from("pembayaran").select("*").eq("warga_id", id);
    const a = await supabase.from("pengangkutan").select("*").eq("warga_id", id);
    setHistory({ sampah: s.data || [], bayar: b.data || [], angkut: a.data || [] });
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        supabase.from("warga").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => {
          if (data) { setWarga(data); setForm({ ...form, nama: data.nama, alamat: data.alamat }); refresh(data.id); }
        });
      }
    });
  }, []);

  const saveProfile = async () => {
    if (!lating) return alert("Pilih lokasi!");
    const { user } = (await supabase.auth.getUser()).data;
    const payload = { user_id: user.id, nama: form.nama, alamat: form.alamat, location: `POINT(${lating.lng} ${lating.lat})` };
    const { data } = warga ? await supabase.from("warga").update(payload).eq("id", warga.id).select().single() : await supabase.from("warga").insert(payload).select().single();
    if (data) { setWarga(data); alert("Profil disimpan!"); refresh(data.id); }
  };

  const addData = async (table, payload) => {
    if (!warga) return alert("Simpan profil dulu!");
    await supabase.from(table).insert({ warga_id: warga.id, ...payload });
    alert("Berhasil!"); refresh(warga.id);
  };

  const logout = () => { supabase.auth.signOut(); window.location.href = "/"; };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>🏠 Aplikasi Sampah Warga</h1>
        <div className="user-info">
          <span className="user-badge">Warga</span>
          <button onClick={logout} className="dashboard-btn dashboard-btn-danger">Logout</button>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="dashboard-tabs">
          <button 
            className={`dashboard-tab-btn ${activeTab === "profil" ? "active" : ""}`}
            onClick={() => setActiveTab("profil")}
          >
            📍 Profil & Lokasi
          </button>
          <button 
            className={`dashboard-tab-btn ${activeTab === "aksi" ? "active" : ""}`}
            onClick={() => setActiveTab("aksi")}
          >
            ♻️ Kirim Data Sampah
          </button>
          <button 
            className={`dashboard-tab-btn ${activeTab === "riwayat" ? "active" : ""}`}
            onClick={() => setActiveTab("riwayat")}
          >
            📊 Riwayat
          </button>
        </div>

        {activeTab === "profil" && (
          <div className="dashboard-section">
            <h3>Profil & Lokasi</h3>
            <div className="dashboard-grid-2">
              <div>
                <div className="dashboard-form-group">
                  <label>Nama Lengkap</label>
                  <input 
                    placeholder="Nama" 
                    value={form.nama} 
                    onChange={e => setForm({ ...form, nama: e.target.value })} 
                  />
                </div>
                <div className="dashboard-form-group">
                  <label>Alamat</label>
                  <input 
                    placeholder="Alamat" 
                    value={form.alamat} 
                    onChange={e => setForm({ ...form, alamat: e.target.value })} 
                  />
                </div>
                <button onClick={saveProfile} className="dashboard-btn dashboard-btn-primary">
                  💾 Simpan Profil & Lokasi
                </button>
              </div>
              <div>
                <label style={{ display: "block", marginBottom: 10, fontWeight: 500, color: "#374151" }}>
                  Pilih Lokasi di Peta
                </label>
                <Map setLatLng={setLating} selectedMarker={lating} />
              </div>
            </div>
          </div>
        )}

        {activeTab === "aksi" && (
          <div className="dashboard-section">
            <h3>Kirim Data Sampah</h3>
            <div className="dashboard-grid-2">
              <div>
                <div className="dashboard-form-group">
                  <label>Jenis Sampah</label>
                  <input 
                    placeholder="Contoh: Plastik, Kertas, Logam" 
                    onChange={e => setForm({ ...form, jenis: e.target.value })} 
                  />
                </div>
                <div className="dashboard-form-group">
                  <label>Berat (kg)</label>
                  <input 
                    type="number" 
                    placeholder="Contoh: 5" 
                    onChange={e => setForm({ ...form, berat: e.target.value })} 
                  />
                </div>
                <div>
                  <button onClick={() => addData("sampah", { jenis: form.jenis, berat: form.berat })} className="dashboard-btn dashboard-btn-success">
                    📤 Kirim Data Sampah
                  </button>
                  <button onClick={() => addData("pengangkutan", { status: "Menunggu" })} className="dashboard-btn dashboard-btn-info">
                    🚛 Request Pengangkutan
                  </button>
                  <button onClick={() => addData("pembayaran", { status: "Sudah", tanggal: new Date() })} className="dashboard-btn dashboard-btn-success">
                    💳 Bayar Iuran
                  </button>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 200, background: "#f9fafb", borderRadius: 8, textAlign: "center", color: "#9ca3af" }}>
                <div>
                  <div style={{ fontSize: 40, marginBottom: 10 }}>♻️</div>
                  <p>Isi form di samping untuk mengirim data sampah</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "riwayat" && (
          <div className="dashboard-section">
            <h3>Riwayat</h3>
            <div className="dashboard-grid-3">
              <div>
                <h4 style={{ marginBottom: 15, color: "#1f2937" }}>📦 Pengangkutan</h4>
                {history.angkut.length === 0 ? (
                  <p style={{ color: "#9ca3af", textAlign: "center", padding: "20px 0" }}>Tidak ada data</p>
                ) : (
                  history.angkut.map(a => (
                    <div key={a.id} style={{ padding: 12, marginBottom: 8, background: "#f9fafb", borderRadius: 6, borderLeft: "4px solid #667eea" }}>
                      <strong>{a.status}</strong><br/>
                      <small style={{ color: "#6b7280" }}>{a.transporter_id ? "✓ Ada Petugas" : "⏳ Menunggu"}</small>
                    </div>
                  ))
                )}
              </div>
              <div>
                <h4 style={{ marginBottom: 15, color: "#1f2937" }}>💳 Pembayaran</h4>
                {history.bayar.length === 0 ? (
                  <p style={{ color: "#9ca3af", textAlign: "center", padding: "20px 0" }}>Tidak ada data</p>
                ) : (
                  history.bayar.map(b => (
                    <div key={b.id} style={{ padding: 12, marginBottom: 8, background: "#f9fafb", borderRadius: 6, borderLeft: "4px solid #10b981" }}>
                      <strong>{b.status}</strong><br/>
                      <small style={{ color: "#6b7280" }}>{new Date(b.tanggal).toLocaleDateString('id-ID')}</small>
                    </div>
                  ))
                )}
              </div>
              <div>
                <h4 style={{ marginBottom: 15, color: "#1f2937" }}>🗑️ Sampah</h4>
                {history.sampah.length === 0 ? (
                  <p style={{ color: "#9ca3af", textAlign: "center", padding: "20px 0" }}>Tidak ada data</p>
                ) : (
                  history.sampah.map(s => (
                    <div key={s.id} style={{ padding: 12, marginBottom: 8, background: "#f9fafb", borderRadius: 6, borderLeft: "4px solid #f59e0b" }}>
                      <strong>{s.jenis}</strong><br/>
                      <small style={{ color: "#6b7280" }}>{s.berat} kg</small>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
