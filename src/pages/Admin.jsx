import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import Map from "../components/Map";

export default function Admin() {
  const [tab, setTab] = useState("peta");
  const [list, setList] = useState({ warga: [], bayar: [], angkut: [] });
  const [filter, setFilter] = useState("semua");

  const fetchAll = async () => {
    const { data: w } = await supabase.from("warga").select("*, pembayaran(status)");
    const { data: b } = await supabase.from("pembayaran").select("*, warga(nama)");
    const { data: a } = await supabase.from("pengangkutan").select("*, warga(nama), profiles(nama)");
    setList({ warga: w || [], bayar: b || [], angkut: a || [] });
  };

  useEffect(() => {
    const load = async () => {
      await fetchAll();
    };
    load();
  }, []);

  const update = async (table, id, status) => {
    await supabase.from(table).update({ status }).eq("id", id);
    fetchAll();
  };

  const remove = async (table, id) => {
    if (confirm("Hapus?")) {
      await supabase.from(table).delete().eq("id", id);
      fetchAll();
    }
  };

  const logout = () => {
    supabase.auth.signOut();
    window.location.href = "/";
  };

  const filteredWarga = list.warga.filter(w => {
    if (filter === "semua") return true;
    const isSudah = (w.pembayaran || []).some(p => p.status === "sudah");
    return filter === "sudah" ? isSudah : !isSudah;
  });

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>⚙️ Admin Dashboard</h1>
        <div className="user-info">
          <span className="user-badge">Administrator</span>
          <button onClick={logout} className="dashboard-btn dashboard-btn-danger">Logout</button>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="dashboard-tabs">
          <button 
            className={`dashboard-tab-btn ${tab === "peta" ? "active" : ""}`}
            onClick={() => setTab("peta")}
          >
            🗺️ Peta
          </button>
          <button 
            className={`dashboard-tab-btn ${tab === "warga" ? "active" : ""}`}
            onClick={() => setTab("warga")}
          >
            👥 Data Warga ({list.warga.length})
          </button>
          <button 
            className={`dashboard-tab-btn ${tab === "pembayaran" ? "active" : ""}`}
            onClick={() => setTab("pembayaran")}
          >
            💳 Pembayaran ({list.bayar.length})
          </button>
          <button 
            className={`dashboard-tab-btn ${tab === "pengangkutan" ? "active" : ""}`}
            onClick={() => setTab("pengangkutan")}
          >
            🚛 Pengangkutan ({list.angkut.length})
          </button>
        </div>

        {tab === "peta" && (
          <div className="dashboard-section">
            <h3>Peta Lokasi Warga</h3>
            <div style={{ marginBottom: 20, display: "flex", gap: 10 }}>
              <button 
                className={`dashboard-btn ${filter === "semua" ? "dashboard-btn-primary" : "dashboard-btn-secondary"}`}
                onClick={() => setFilter("semua")}
              >
                Semua
              </button>
              <button 
                className={`dashboard-btn ${filter === "sudah" ? "dashboard-btn-success" : "dashboard-btn-secondary"}`}
                onClick={() => setFilter("sudah")}
              >
                Sudah Bayar
              </button>
              <button 
                className={`dashboard-btn ${filter === "belum" ? "dashboard-btn-danger" : "dashboard-btn-secondary"}`}
                onClick={() => setFilter("belum")}
              >
                Belum Bayar
              </button>
            </div>
            <Map data={filteredWarga} />
          </div>
        )}

        {tab === "warga" && (
          <div className="dashboard-section">
            <h3>Data Warga Terdaftar</h3>
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Alamat</th>
                  <th>Status Pembayaran</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {list.warga.length === 0 ? (
                  <tr><td colSpan="4" style={{ textAlign: "center", padding: "30px", color: "#9ca3af" }}>Tidak ada data warga</td></tr>
                ) : (
                  list.warga.map(w => (
                    <tr key={w.id}>
                      <td>{w.nama}</td>
                      <td>{w.alamat}</td>
                      <td>
                        <span style={{ 
                          padding: "4px 12px", 
                          borderRadius: "20px", 
                          fontSize: "12px",
                          fontWeight: 600,
                          background: (w.pembayaran || []).some(p => p.status === "sudah") ? "#dcfce7" : "#fee2e2",
                          color: (w.pembayaran || []).some(p => p.status === "sudah") ? "#166534" : "#991b1b"
                        }}>
                          {(w.pembayaran || []).some(p => p.status === "sudah") ? "✓ Sudah Bayar" : "⏳ Belum Bayar"}
                        </span>
                      </td>
                      <td>
                        <button onClick={() => remove("warga", w.id)} className="dashboard-btn dashboard-btn-danger">
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "pembayaran" && (
          <div className="dashboard-section">
            <h3>Verifikasi Pembayaran Iuran</h3>
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Warga</th>
                  <th>Status</th>
                  <th>Tanggal</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {list.bayar.length === 0 ? (
                  <tr><td colSpan="4" style={{ textAlign: "center", padding: "30px", color: "#9ca3af" }}>Tidak ada data pembayaran</td></tr>
                ) : (
                  list.bayar.map(p => (
                    <tr key={p.id}>
                      <td>{p.warga?.nama}</td>
                      <td>
                        <span style={{ 
                          padding: "4px 12px", 
                          borderRadius: "4px", 
                          fontSize: "12px",
                          fontWeight: 600,
                          background: p.status === "sudah" ? "#dcfce7" : "#fef3c7",
                          color: p.status === "sudah" ? "#166534" : "#92400e"
                        }}>
                          {p.status === "sudah" ? "✓ Sudah" : "⏳ Belum"}
                        </span>
                      </td>
                      <td>{new Date(p.tanggal).toLocaleDateString('id-ID')}</td>
                      <td>
                        {p.status !== "sudah" && (
                          <button onClick={() => update("pembayaran", p.id, "sudah")} className="dashboard-btn dashboard-btn-success">
                            Verifikasi
                          </button>
                        )}
                        <button onClick={() => remove("pembayaran", p.id)} className="dashboard-btn dashboard-btn-danger">
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "pengangkutan" && (
          <div className="dashboard-section">
            <h3>Manajemen Pengangkutan Sampah</h3>
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Warga</th>
                  <th>Driver</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {list.angkut.length === 0 ? (
                  <tr><td colSpan="4" style={{ textAlign: "center", padding: "30px", color: "#9ca3af" }}>Tidak ada data pengangkutan</td></tr>
                ) : (
                  list.angkut.map(a => (
                    <tr key={a.id}>
                      <td>{a.warga?.nama}</td>
                      <td>{a.profiles?.nama || "—"}</td>
                      <td>
                        <span style={{ 
                          padding: "4px 12px", 
                          borderRadius: "4px", 
                          fontSize: "12px",
                          fontWeight: 600,
                          background: a.status === "selesai" ? "#dcfce7" : "#dbeafe",
                          color: a.status === "selesai" ? "#166534" : "#0c4a6e"
                        }}>
                          {a.status}
                        </span>
                      </td>
                      <td>
                        {a.status !== "selesai" && (
                          <button onClick={() => update("pengangkutan", a.id, "selesai")} className="dashboard-btn dashboard-btn-success">
                            Selesai
                          </button>
                        )}
                        <button onClick={() => remove("pengangkutan", a.id)} className="dashboard-btn dashboard-btn-danger">
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
