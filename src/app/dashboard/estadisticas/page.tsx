"use client";

import { onAuthStateChanged } from "firebase/auth";
import { collection, getDocs } from "firebase/firestore";
import { useEffect, useState } from "react";
import { auth, db } from "../../../lib/firebase";
import { AlertTriangle, BarChart3, Building2, DoorClosed, ShieldCheck, Users } from "lucide-react";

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
  fechaEmision?: any;
}

export default function EstadisticasPage() {
  const [refugios, setRefugios] = useState<Refugio[]>([]);
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cargar = async () => {
      setLoading(true);
      try {
        const [refugiosSnapshot, alertasSnapshot] = await Promise.all([
          getDocs(collection(db, "refugios")),
          getDocs(collection(db, "alertas")),
        ]);
        setRefugios(refugiosSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) as Refugio[]);
        setAlertas(alertasSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) as Alerta[]);
      } catch (error) {
        console.error("Error obteniendo estadísticas:", error);
      } finally {
        setLoading(false);
      }
    };

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        cargar();
      } else {
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const capacidadTotal = refugios.reduce((total, refugio) => total + (refugio.capacidadMaxima || 0), 0);
  const personasAlbergadas = refugios.reduce((total, refugio) => total + (refugio.personasAlbergadas || 0), 0);
  const ocupacion = capacidadTotal > 0 ? Math.min(100, Math.round((personasAlbergadas / capacidadTotal) * 100)) : 0;

  const disponibles = refugios.filter((refugio) => {
    const estado = refugio.estado?.toLowerCase() || "";
    const capacidad = refugio.capacidadMaxima || 0;
    const personas = refugio.personasAlbergadas || 0;
    return estado !== "cerrado" && estado !== "inactivo" && estado !== "lleno" && estado !== "en capacidad máxima" && !(capacidad > 0 && personas >= capacidad);
  }).length;

  const llenos = refugios.filter((refugio) => {
    const estado = refugio.estado?.toLowerCase() || "";
    const capacidad = refugio.capacidadMaxima || 0;
    const personas = refugio.personasAlbergadas || 0;
    return estado === "lleno" || estado === "en capacidad máxima" || (capacidad > 0 && personas >= capacidad);
  }).length;

  const cerrados = refugios.filter((refugio) => {
    const estado = refugio.estado?.toLowerCase() || "";
    return estado === "cerrado" || estado === "inactivo";
  }).length;

  return (
    <div className="flex h-full flex-col bg-guinda">
      <header className="flex h-[100px] shrink-0 items-center px-10 text-white">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
          <BarChart3 className="h-6 w-6 text-dorado" />
        </div>
        <div className="ml-4">
          <h1 className="text-[1.75rem] font-bold tracking-tight">Estadísticas</h1>
          <p className="mt-0.5 text-sm font-medium text-white/60">Estado operativo de la red de refugios</p>
        </div>
      </header>

      <div className="flex flex-1 flex-col overflow-y-auto rounded-tl-[2.5rem] bg-[#f4f6f8] p-10 shadow-inner">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-[1.25rem] bg-white p-6 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)]">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f5ebed] text-guinda"><Users className="h-5 w-5" /></div>
              <div><p className="text-sm font-semibold text-gray-500">Porcentaje de ocupación</p><p className="text-3xl font-extrabold text-gray-900">{loading ? "—" : `${ocupacion}%`}</p></div>
            </div>
            <p className="mt-3 text-xs font-medium text-gray-500">{personasAlbergadas.toLocaleString("es-MX")} de {capacidadTotal.toLocaleString("es-MX")} personas</p>
          </div>

          <div className="rounded-[1.25rem] bg-white p-6 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)]">
            <div className="flex items-center gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-700"><ShieldCheck className="h-5 w-5" /></div><div><p className="text-sm font-semibold text-gray-500">Disponibles</p><p className="text-3xl font-extrabold text-gray-900">{loading ? "—" : disponibles}</p></div></div>
          </div>

          <div className="rounded-[1.25rem] bg-white p-6 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)]">
            <div className="flex items-center gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700"><Building2 className="h-5 w-5" /></div><div><p className="text-sm font-semibold text-gray-500">En capacidad máxima</p><p className="text-3xl font-extrabold text-gray-900">{loading ? "—" : llenos}</p></div></div>
          </div>

          <div className="rounded-[1.25rem] bg-white p-6 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)]">
            <div className="flex items-center gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-600"><DoorClosed className="h-5 w-5" /></div><div><p className="text-sm font-semibold text-gray-500">Cerrados</p><p className="text-3xl font-extrabold text-gray-900">{loading ? "—" : cerrados}</p></div></div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          <section className="rounded-[1.25rem] bg-white p-8 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)]">
            <h2 className="text-lg font-bold text-gray-900">Ocupación por refugio</h2>
            <div className="mt-6 space-y-5">
              {loading ? <p className="text-sm text-gray-400">Cargando datos...</p> : refugios.map((refugio) => {
                const capacidad = refugio.capacidadMaxima || 0;
                const personas = refugio.personasAlbergadas || 0;
                const porcentaje = capacidad > 0 ? Math.min(100, Math.round((personas / capacidad) * 100)) : 0;
                return (
                  <div key={refugio.id}>
                    <div className="mb-2 flex justify-between gap-4 text-sm"><span className="font-bold text-gray-800">{refugio.nombre || "Refugio sin nombre"}</span><span className="font-extrabold text-guinda">{porcentaje}%</span></div>
                    <div className="h-3 overflow-hidden rounded-full bg-gray-100"><div className={`h-full rounded-full ${porcentaje >= 85 ? "bg-[#C89B3C]" : "bg-guinda"}`} style={{ width: `${porcentaje}%` }} /></div>
                  </div>
                );
              })}
              {!loading && refugios.length === 0 && <p className="text-sm text-gray-400">No hay refugios registrados.</p>}
            </div>
          </section>

          <aside className="rounded-[1.25rem] bg-white p-8 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)]">
            <div className="flex items-center gap-3"><AlertTriangle className="h-5 w-5 text-guinda" /><h2 className="text-lg font-bold text-gray-900">Historial de alertas</h2></div>
            <div className="mt-5 max-h-[360px] space-y-3 overflow-y-auto pr-1">
              {loading ? <p className="text-sm text-gray-400">Cargando alertas...</p> : alertas.map((alerta) => (
                <div key={alerta.id} className="rounded-xl border border-gray-100 p-4">
                  <div className="flex items-center justify-between gap-3"><p className="font-bold text-gray-800">{alerta.titulo || "Alerta sin título"}</p><span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-bold uppercase text-gray-600">{alerta.nivel || "N/A"}</span></div>
                  <p className="mt-2 text-xs font-medium text-gray-500">{alerta.activa ? "Activa" : "Finalizada"}</p>
                </div>
              ))}
              {!loading && alertas.length === 0 && <p className="text-sm text-gray-400">No hay alertas registradas.</p>}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
