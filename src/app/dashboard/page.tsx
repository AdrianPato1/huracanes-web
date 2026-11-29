"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, limit, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { AlertTriangle, Shield, Users, PieChart, RefreshCw, Wifi } from "lucide-react";

interface Refugio {
  id: string;
  nombre?: string;
  capacidadMaxima?: number;
  personasAlbergadas?: number;
  estado?: string;
}

interface Alerta {
  id: string;
  nivel?: string;
  titulo?: string;
  activa?: boolean;
}

export default function DashboardPage() {
  const [refugios, setRefugios] = useState<Refugio[]>([]);
  const [alertaVigente, setAlertaVigente] = useState<Alerta | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const cargarEstadisticas = async () => {
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, "refugios"));
      setRefugios(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })) as Refugio[]);
      setLastUpdate(new Date());
    } catch (error) {
      console.error("Error obteniendo estadísticas:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarEstadisticas();

    const alertasQuery = query(
      collection(db, "alertas"),
      where("activa", "==", true),
      orderBy("fechaEmision", "desc"),
      limit(1)
    );

    const unsubscribe = onSnapshot(alertasQuery, (snapshot) => {
      if (snapshot.empty) {
        setAlertaVigente(null);
        return;
      }
      const alerta = snapshot.docs[0];
      setAlertaVigente({ id: alerta.id, ...alerta.data() } as Alerta);
    });

    return () => unsubscribe();
  }, []);

  const refugiosActivos = refugios.filter((refugio) => {
    const estado = refugio.estado?.toLowerCase();
    return estado !== "inactivo" && estado !== "cerrado";
  });
  const capacidadTotal = refugiosActivos.reduce((total, refugio) => total + (refugio.capacidadMaxima || 0), 0);
  const personasAlbergadas = refugiosActivos.reduce((total, refugio) => total + (refugio.personasAlbergadas || 0), 0);
  const ocupacionGeneral = capacidadTotal > 0
    ? Math.min(100, Math.round((personasAlbergadas / capacidadTotal) * 100))
    : 0;
  const refugiosLlenos = refugiosActivos.filter((refugio) => {
    const capacidad = refugio.capacidadMaxima || 0;
    const personas = refugio.personasAlbergadas || 0;
    return refugio.estado?.toLowerCase() === "lleno" || (capacidad > 0 && personas / capacidad >= 0.85);
  }).length;
  const refugiosDisponibles = Math.max(0, refugiosActivos.length - refugiosLlenos);

  const alertaConfig: Record<string, { nombre: string; clase: string }> = {
    verde: { nombre: "Alerta Verde", clase: "bg-green-500 text-white" },
    amarillo: { nombre: "Alerta Amarilla", clase: "bg-yellow-400 text-gray-900" },
    naranja: { nombre: "Alerta Naranja", clase: "bg-[#f97316] text-gray-900" },
    rojo: { nombre: "Alerta Roja", clase: "bg-red-600 text-white" },
  };
  const nivelAlerta = alertaVigente?.nivel?.toLowerCase() || "verde";
  const alertaActual = alertaConfig[nivelAlerta] || { nombre: "Sin alerta activa", clase: "bg-white/10 text-white" };

  return (
    <div className="flex h-full flex-col bg-guinda">
      {/* Encabezado Principal */}
      <header className="flex h-[100px] shrink-0 items-center justify-between px-10 text-white">
        <h1 className="text-[1.75rem] font-bold tracking-tight">Panel de Control</h1>
        <div className="flex items-center gap-5">
          <div className={`flex items-center rounded-full px-5 py-2.5 text-sm font-bold shadow-sm ${alertaActual.clase}`}>
            <AlertTriangle className="mr-2 h-5 w-5 fill-current" />
            {alertaActual.nombre}
          </div>
          <button
            onClick={cargarEstadisticas}
            disabled={loading}
            className="flex h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-bold transition-colors hover:bg-white/20 disabled:opacity-60"
            title="Actualizar estadísticas"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Actualizar
          </button>
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e6d5b8] text-sm font-bold text-guinda-dark shadow-sm">
            AD
          </div>
        </div>
      </header>

      {/* Contenido (Fondo Claro con Borde Redondeado) */}
      <div className="flex flex-1 flex-col overflow-y-auto rounded-tl-[2.5rem] bg-[#f4f6f8] p-10 shadow-inner">

        {/* Tarjetas de Métricas (KPIs) */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">

          {/* Tarjeta 1 */}
          <div className="rounded-[1.25rem] bg-white p-7 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)]">
            <div className="flex items-center gap-5">
              <div className="flex h-[3.25rem] w-[3.25rem] items-center justify-center rounded-full bg-[#f5ebed] text-guinda-dark">
                <Shield className="h-6 w-6 fill-current" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-500">Refugios Habilitados</p>
                <h3 className="mt-1 text-[2.5rem] leading-none font-extrabold text-gray-900">{loading ? "—" : refugiosActivos.length}</h3>
              </div>
            </div>
            <p className="mt-4 text-sm font-medium text-gray-500">de {refugios.length} registrados</p>
          </div>

          {/* Tarjeta 2 */}
          <div className="rounded-[1.25rem] bg-white p-7 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)]">
            <div className="flex items-center gap-5">
              <div className="flex h-[3.25rem] w-[3.25rem] items-center justify-center rounded-full bg-[#f5ebed] text-guinda-dark">
                <Users className="h-6 w-6 fill-current" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-500">Capacidad Total</p>
                <h3 className="mt-1 text-[2.5rem] leading-none font-extrabold text-gray-900">{loading ? "—" : capacidadTotal.toLocaleString("es-MX")}</h3>
              </div>
            </div>
            <p className="mt-4 text-sm font-medium text-gray-500">personas</p>
          </div>

          {/* Tarjeta 3 */}
          <div className="rounded-[1.25rem] bg-white p-7 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)]">
            <div className="flex items-center gap-5">
              <div className="flex h-[3.25rem] w-[3.25rem] items-center justify-center rounded-full bg-[#f5ebed] text-guinda-dark">
                <PieChart className="h-6 w-6 fill-current" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-500">Ocupación Actual</p>
                <h3 className="mt-1 text-[2.5rem] leading-none font-extrabold text-gray-900">{loading ? "—" : `${ocupacionGeneral}%`}</h3>
              </div>
            </div>
            <p className="mt-4 text-sm font-medium text-gray-500">{personasAlbergadas.toLocaleString("es-MX")} de {capacidadTotal.toLocaleString("es-MX")} personas</p>
          </div>

        </div>

        {/* Gráfica y Estado de la Red */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_280px]">

          {/* Gráfica de Ocupación por Refugio */}
          <div className="flex min-h-[390px] flex-col rounded-[1.25rem] bg-white p-8 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-[1.35rem] font-bold text-gray-900">Ocupación por refugio</h2>
                <p className="mt-1 text-sm font-medium text-gray-500">
                  Porcentaje de capacidad utilizada
                  {lastUpdate && ` · actualizado ${lastUpdate.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}`}
                </p>
              </div>
              <div className="flex items-center gap-4 text-sm font-semibold text-gray-600">
                <div className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-[3px] bg-guinda"></span> Normal</div>
                <div className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-[3px] bg-[#C89B3C]"></span> Crítica (&gt;85%)</div>
              </div>
            </div>

            {loading ? (
              <div className="flex flex-1 items-center justify-center text-sm font-medium text-gray-400">Cargando datos desde Firebase...</div>
            ) : refugiosActivos.length === 0 ? (
              <div className="flex flex-1 items-center justify-center text-sm font-medium text-gray-400">No hay refugios registrados</div>
            ) : (
              <div className="mt-8 grid flex-1 gap-3 overflow-y-auto pr-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
                {refugiosActivos.map((refugio) => {
                  const capacidad = refugio.capacidadMaxima || 0;
                  const personas = refugio.personasAlbergadas || 0;
                  const porcentaje = capacidad > 0 ? Math.min(100, Math.round((personas / capacidad) * 100)) : 0;
                  const critica = porcentaje >= 85;
                  return (
                    <div key={refugio.id} className="rounded-xl border border-gray-100 p-4">
                      <div className="mb-3 flex items-start justify-between gap-2">
                        <p className="max-w-[140px] text-sm font-bold text-gray-800">{refugio.nombre || "Refugio sin nombre"}</p>
                        <span className={`text-sm font-extrabold ${critica ? "text-[#9a7022]" : "text-guinda"}`}>{porcentaje}%</span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                        <div className={`h-full rounded-full ${critica ? "bg-[#C89B3C]" : "bg-guinda"}`} style={{ width: `${porcentaje}%` }} />
                      </div>
                      <p className="mt-2 text-xs font-medium text-gray-500">{personas.toLocaleString("es-MX")} / {capacidad.toLocaleString("es-MX")} personas</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Estado de la Red y Refugios Disponibles */}
          <aside className="rounded-[1.25rem] bg-white p-7 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)]">
            <div className="flex items-center gap-3">
              <div className={`flex h-11 w-11 items-center justify-center rounded-full ${refugiosLlenos > 0 ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"}`}>
                <Wifi className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-gray-400">Estado de la red</p>
                <p className={`mt-1 text-lg font-extrabold ${refugiosLlenos > 0 ? "text-amber-700" : "text-green-700"}`}>
                  {refugiosLlenos > 0 ? "Atención requerida" : "Operativa"}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-green-50 px-4 py-3">
                <span className="text-sm font-bold text-green-800">Disponibles</span>
                <span className="text-xl font-extrabold text-green-800">{refugiosDisponibles}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3">
                <span className="text-sm font-bold text-amber-800">Llenos o críticos</span>
                <span className="text-xl font-extrabold text-amber-800">{refugiosLlenos}</span>
              </div>
            </div>

            {refugiosLlenos > 0 && (
              <div className="mt-5 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium leading-relaxed text-amber-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                Algunos refugios superan el 85% de capacidad.
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
