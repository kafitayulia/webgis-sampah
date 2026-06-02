import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import Map, { parseLocation } from "../components/Map";

export default function Transporter() {
  const [tab, setTab] = useState("peta");
  const [data, setData] = useState({ warga: [], tugas: [] });
  const [myId, setMyId] = useState(null);

  const fetchAll = async (tid) => {
    const { data: w } = await supabase.from("warga").select("*, pembayaran(status)");
    const { data: t } = await supabase.from("pengangkutan").select("*, warga(*)").eq("transporter_id", tid || myId);
    setData({ warga: w || [], tugas: t || [] });
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) { setMyId(user.id); fetchAll(user.id); }
    });
  }, []);

  const handleAction = async (id, status) => { 
    await supabase.from("pengangkutan").update({ status }).eq("id", id); 
    fetchAll(); 
  };

  const openRoute = (loc) => {
    const p = parseLocation(loc);
    if (p) window.open(`https://google.com/maps?q=${p.lat},${p.lng}`, "_blank");
    else alert("Lokasi tidak tersedia");
  };

  const logout = () => { 
    supabase.auth.signOut(); 
    window.location.href = "/"; 
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>🚛 Driver Dashboard</h1>
        <div className="user-info">
          <span className="user-badge">Transporter</span>
          <button onClick={logout} className="dashboard-btn dashboard-btn-danger">Logout</button>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="dashboard-tabs">
          <button 
            className={`dashboard-tab-btn ${tab === "peta" ? "active" : ""}`}
            onClick={() => setTab("peta")}
          >
            🗺️ Peta Warga
          </button>
          <button 
            className={`dashboard-tab-btn ${tab === "warga" ? "active" : ""}`}
            onClick={() => setTab("warga")}
          >
            👥 Daftar Warga ({data.warga.length})
          </button>
          <button 
            className={`dashboard-tab-btn ${tab === "tugas" ? "active" : ""}`}
            onClick={() => setTab("tugas")}
          >
            📋 Tugas Saya ({data.tugas.length})
          </button>
        </div>

        {tab === "peta" && (
          <div className="dashboard-section">
            <h3>Peta Lokasi Warga</h3>
            <Map data={data.warga} />
          </div>
        )}

        {tab === "warga" && (
          <div className="dashboard-section">
            <h3>Daftar Warga untuk Pengangkutan</h3>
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
                {data.warga.length === 0 ? (
                  <tr><td colSpan="4" style={{ textAlign: "center", padding: "30px", color: "#9ca3af" }}>Tidak ada data warga</td></tr>
                ) : (
                  data.warga.map(w => (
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
                        <button 
                          onClick={() => supabase.from("pengangkutan").insert({ warga_id: w.id, transporter_id: myId, status: "proses" }).then(() => fetchAll())} 
                          className="dashboard-btn dashboard-btn-success"
                        >
                          Ambil
                        </button>
                        <button 
                          onClick={() => openRoute(w.location)} 
                          className="dashboard-btn dashboard-btn-info"
                        >
                          Rute
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "tugas" && (
          <div className="dashboard-section">
            <h3>Tugas Pengangkutan Saya</h3>
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Warga</th>
                  <th>Alamat</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.tugas.length === 0 ? (
                  <tr><td colSpan="4" style={{ textAlign: "center", padding: "30px", color: "#9ca3af" }}>Tidak ada tugas pengangkutan</td></tr>
                ) : (
                  data.tugas.map(t => (
                    <tr key={t.id}>
                      <td>{t.warga?.nama}</td>
                      <td>{t.warga?.alamat}</td>
                      <td>
                        <span style={{ 
                          padding: "4px 12px", 
                          borderRadius: "4px", 
                          fontSize: "12px",
                          fontWeight: 600,
                          background: t.status === "selesai" ? "#dcfce7" : t.status === "proses" ? "#fef3c7" : "#dbeafe",
                          color: t.status === "selesai" ? "#166534" : t.status === "proses" ? "#92400e" : "#0c4a6e"
                        }}>
                          {t.status}
                        </span>
                      </td>
                      <td>
                        {t.status === "proses" && (
                          <button 
                            onClick={() => handleAction(t.id, "selesai")} 
                            className="dashboard-btn dashboard-btn-success"
                          >
                            Selesai
                          </button>
                        )}
                        <button 
                          onClick={() => openRoute(t.warga?.location)} 
                          className="dashboard-btn dashboard-btn-info"
                        >
                          Rute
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
