
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { onValue, push, ref } from "firebase/database";
import { database } from "./firebase/config";
import "./App.css";

type Pasaje = {
  id: string;
  pasajero: string;
  dni: string;
  origen: string;
  destino: string;
  fecha: string;
  hora: string;
  asiento: number;
  precio: number;
  creado: number;
};

const asientos = Array.from({ length: 20 }, (_, i) => i + 1);

function App() {
  const [pasajes, setPasajes] = useState<Pasaje[]>([]);
  const [pasajero, setPasajero] = useState("");
  const [dni, setDni] = useState("");
  const [origen, setOrigen] = useState("Lima");
  const [destino, setDestino] = useState("Huancayo");
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("08:00");
  const [asiento, setAsiento] = useState<number | null>(null);
  const [precio, setPrecio] = useState("45");
  const [busqueda, setBusqueda] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const pasajesRef = ref(database, "pasajes");

    const cancelar = onValue(
      pasajesRef,
      (snapshot) => {
        const datos = snapshot.val();

        if (!datos) {
          setPasajes([]);
          return;
        }

        const lista: Pasaje[] = Object.entries(datos).map(
          ([id, valor]) => ({
            ...(valor as Omit<Pasaje, "id">),
            id,
          })
        );

        lista.sort((a, b) => b.creado - a.creado);
        setPasajes(lista);
      },
      (error) => {
        setMensaje("Error de Firebase: " + error.message);
      }
    );

    return () => cancelar();
  }, []);

  const ocupados = useMemo(() => {
    if (!fecha || !origen || !destino || !hora) return [];

    return pasajes
      .filter(
        (p) =>
          p.fecha === fecha &&
          p.hora === hora &&
          p.origen.toLowerCase() === origen.trim().toLowerCase() &&
          p.destino.toLowerCase() === destino.trim().toLowerCase()
      )
      .map((p) => p.asiento);
  }, [pasajes, fecha, hora, origen, destino]);

  const ingresos = pasajes.reduce((total, p) => total + p.precio, 0);
  const hoy = new Date().toLocaleDateString("en-CA");
  const ventasHoy = pasajes.filter((p) => p.fecha === hoy).length;
  const asientosLibres = 20 - ocupados.length;

  const pasajesFiltrados = pasajes.filter((p) => {
    const texto = busqueda.toLowerCase().trim();

    return (
      p.pasajero.toLowerCase().includes(texto) ||
      p.dni.includes(texto) ||
      p.destino.toLowerCase().includes(texto)
    );
  });

 async function registrarPasaje(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMensaje("");

    if (!fecha) {
      setMensaje("Selecciona la fecha del viaje.");
      return;
    }

    if (origen.trim().toLowerCase() === destino.trim().toLowerCase()) {
      setMensaje("El origen y el destino deben ser diferentes.");
      return;
    }

    if (dni.trim().length !== 8 || !/^\d{8}$/.test(dni.trim())) {
      setMensaje("El DNI debe contener exactamente 8 números.");
      return;
    }

    if (!asiento) {
      setMensaje("Selecciona un asiento.");
      return;
    }

    if (ocupados.includes(asiento)) {
      setMensaje("Ese asiento ya aparece ocupado. Selecciona otro.");
      setAsiento(null);
      return;
    }

    const monto = Number(precio);

    if (!Number.isFinite(monto) || monto <= 0) {
      setMensaje("Ingresa un precio válido mayor que cero.");
      return;
    }

    setGuardando(true);

    try {
      const nuevoPasaje = {
        pasajero: pasajero.trim(),
        dni: dni.trim(),
        origen: origen.trim(),
        destino: destino.trim(),
        fecha,
        hora,
        asiento,
        precio: monto,
        creado: Date.now(),
      };

      await push(ref(database, "pasajes"), nuevoPasaje);

      setMensaje("¡Pasaje registrado correctamente!");
      setPasajero("");
      setDni("");
      setAsiento(null);
      setPrecio("45");
    } catch (error) {
      const detalle =
        error instanceof Error ? error.message : "Error desconocido";

      setMensaje("No se pudo guardar el pasaje: " + detalle);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <main className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">🚌</div>
          <div>
            <h2>RutaBus</h2>
            <span>Gestión de transporte</span>
          </div>
        </div>

        <p className="menu-label">MENÚ PRINCIPAL</p>
        <a className="menu-item active" href="#inicio">▦ Dashboard</a>
        <a className="menu-item" href="#venta">▣ Venta de pasajes</a>
        <a className="menu-item" href="#asientos">▦ Asientos</a>
        <a className="menu-item" href="#ventas">☷ Registro de ventas</a>

        <div className="sidebar-bottom">
          <div className="status-dot" />
          <div>
            <strong>Base de datos</strong>
            <span>Firebase Realtime Database</span>
          </div>
        </div>
      </aside>

      <section className="main-content" id="inicio">
        <header className="topbar">
          <div>
            <span className="eyebrow">SISTEMA DE TRANSPORTE</span>
            <h1>Panel de administración</h1>
            <p>Administra tus viajes y ventas de pasajes.</p>
          </div>
          <div className="admin-avatar">A</div>
        </header>

        <section className="stats">
          <article className="stat-card">
            <div className="stat-icon purple">▣</div>
            <p>Pasajes registrados</p>
            <h2>{pasajes.length}</h2>
            <span>Total de registros en Firebase</span>
          </article>

          <article className="stat-card">
            <div className="stat-icon green">S/</div>
            <p>Ingresos registrados</p>
            <h2>
              S/ {ingresos.toLocaleString("es-PE", {
                minimumFractionDigits: 2,
              })}
            </h2>
            <span>Suma de los pasajes registrados</span>
          </article>

          <article className="stat-card">
            <div className="stat-icon orange">◷</div>
            <p>Ventas para hoy</p>
            <h2>{ventasHoy}</h2>
            <span>Pasajes con fecha de hoy</span>
          </article>

          <article className="stat-card">
            <div className="stat-icon blue">▦</div>
            <p>Asientos disponibles</p>
            <h2>{asientosLibres} / 20</h2>
            <span>Para la ruta y horario seleccionados</span>
          </article>
        </section>

        <section className="panel booking-panel" id="venta">
          <div className="section-heading">
            <div>
              <h2>Registrar venta de pasaje</h2>
              <p>Completa los datos del pasajero y selecciona su asiento.</p>
            </div>
            <span className="pill">Nueva venta</span>
          </div>

          <form onSubmit={registrarPasaje}>
            <div className="form-grid">
              <label>
                Nombre completo del pasajero
                <input
                  value={pasajero}
                  onChange={(e) => setPasajero(e.target.value)}
                  placeholder="Ej. Juan Pérez"
                  required
                  maxLength={100}
                />
              </label>

              <label>
                DNI
                <input
                  value={dni}
                  onChange={(e) =>
                    setDni(e.target.value.replace(/\D/g, "").slice(0, 8))
                  }
                  placeholder="8 dígitos"
                  inputMode="numeric"
                  required
                  maxLength={8}
                />
              </label>

              <label>
                Origen
                <input
                  value={origen}
                  onChange={(e) => {
                    setOrigen(e.target.value);
                    setAsiento(null);
                  }}
                  required
                  maxLength={60}
                />
              </label>

              <label>
                Destino
                <input
                  value={destino}
                  onChange={(e) => {
                    setDestino(e.target.value);
                    setAsiento(null);
                  }}
                  required
                  maxLength={60}
                />
              </label>

              <label>
                Fecha del viaje
                <input
                  type="date"
                  value={fecha}
                  min={hoy}
                  onChange={(e) => {
                    setFecha(e.target.value);
                    setAsiento(null);
                  }}
                  required
                />
              </label>

              <label>
                Hora de salida
                <select
                  value={hora}
                  onChange={(e) => {
                    setHora(e.target.value);
                    setAsiento(null);
                  }}
                >
                  <option value="06:00">06:00 a. m.</option>
                  <option value="08:00">08:00 a. m.</option>
                  <option value="10:00">10:00 a. m.</option>
                  <option value="14:00">02:00 p. m.</option>
                  <option value="18:00">06:00 p. m.</option>
                  <option value="21:00">09:00 p. m.</option>
                </select>
              </label>

              <label>
                Precio del pasaje (S/)
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value)}
                  required
                />
              </label>
            </div>

            <div className="seat-section" id="asientos">
              <div className="section-heading">
                <div>
                  <h3>Selecciona un asiento</h3>
                  <p>20 asientos de ejemplo para este bus.</p>
                </div>
                <div className="seat-legend">
                  <span><i className="legend-free" /> Libre</span>
                  <span><i className="legend-taken" /> Ocupado</span>
                  <span><i className="legend-selected" /> Elegido</span>
                </div>
              </div>

              {!fecha && (
                <p className="helper-text">
                  Selecciona primero la fecha del viaje para ver los asientos.
                </p>
              )}

              <div className="bus-layout">
                <div className="driver">🚍 CONDUCTOR</div>
                <div className="seat-grid">
                  {asientos.map((numero) => {
                    const ocupado = ocupados.includes(numero);
                    const elegido = asiento === numero;

                    return (
                      <button
                        key={numero}
                        type="button"
                        className={`seat ${ocupado ? "taken" : ""} ${
                          elegido ? "selected" : ""
                        }`}
                        disabled={!fecha || ocupado}
                        onClick={() => setAsiento(numero)}
                        aria-label={`Asiento ${numero}${
                          ocupado ? ", ocupado" : ""
                        }`}
                      >
                        {numero}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="booking-footer">
              <div>
                <span className="muted">Asiento elegido</span>
                <strong>{asiento ? `N.º ${asiento}` : "Ninguno"}</strong>
              </div>
              <div>
                <span className="muted">Total del pasaje</span>
                <strong>S/ {Number(precio || 0).toFixed(2)}</strong>
              </div>
              <button
                type="submit"
                className="primary-button"
                disabled={guardando}
              >
                {guardando ? "Guardando..." : "Registrar pasaje →"}
              </button>
            </div>

            {mensaje && (
              <p
                className={`message ${
                  mensaje.startsWith("¡") ? "success" : "error"
                }`}
                role="status"
              >
                {mensaje}
              </p>
            )}
          </form>
        </section>

        <section className="panel sales-panel" id="ventas">
          <div className="section-heading sales-heading">
            <div>
              <h2>Registro de ventas</h2>
              <p>Pasajes cargados desde Firebase en tiempo real.</p>
            </div>
            <input
              className="search-input"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar pasajero, DNI o destino..."
              aria-label="Buscar pasajes"
            />
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Pasajero</th>
                  <th>DNI</th>
                  <th>Ruta</th>
                  <th>Fecha y hora</th>
                  <th>Asiento</th>
                  <th>Precio</th>
                </tr>
              </thead>
              <tbody>
                {pasajesFiltrados.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.pasajero}</strong></td>
                    <td>{p.dni}</td>
                    <td>{p.origen} – {p.destino}</td>
                    <td>{p.fecha} · {p.hora}</td>
                    <td><span className="seat-badge">{p.asiento}</span></td>
                    <td className="price-cell">S/ {p.precio.toFixed(2)}</td>
                  </tr>
                ))}

                {pasajesFiltrados.length === 0 && (
                  <tr>
                    <td colSpan={6} className="empty-state">
                      {pasajes.length === 0
                        ? "Todavía no hay ventas registradas."
                        : "No se encontraron pasajes con esa búsqueda."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="footer">
          Sistema de Venta de Pasajes · RutaBus
        </footer>
      </section>
    </main>
  );
}

export default App;
