"use client";

import { useState, useEffect } from "react";
import TrainList from "@/app/components/train-list";
import Map from "@/app/components/map";
import { supabase, onAuthChange, signOut} from "@/lib/supabase";
import Link from "next/link";

export default function Page() {
  // state: "the current station", starts empty until user picks one.
  const [station, setStation] = useState("");
  const [stations, setStations] = useState([]);
  const [trains, setTrains] = useState([]);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [favourites, setFavourites] = useState([]);

  const alreadyFaved = favourites.some((f) => f.station_code === station);

  useEffect(() => {
    const unsub = onAuthChange((u) => {
      setUser(u);
      if (!u) setFavourites([]);
      else loadFavourites();
    });
    return () => unsub.data.subscription.unsubscribe();
  }, []);

  async function loadFavourites() {
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch("/api/favourites", {
      headers: { Authorization: `Bearer ${session?.access_token}` },
    });
    if (!res.ok) return setFavourites([]);
    const json = await res.json();
    setFavourites(json.favourites);
  }

  async function removeFavourite(id) {
  const { data: { session } } = await supabase.auth.getSession();
  await fetch(`/api/favourites?id=${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${session?.access_token}` },
  });
  await loadFavourites();
}

  async function favouriteSelected() {
    const s = stations.find((x) => x.code === station);
    if (!s || !user) return;
    const { data: { session } } = await supabase.auth.getSession();
    await fetch("/api/favourites", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token}`,
      },
      body: JSON.stringify({ stationCode: s.code, stationName: s.name }),
    });
    await loadFavourites();
  }

  // On first load, fetch the station list once.
  useEffect(() => {
    fetch("/api/stations")
      .then((r) => r.json())
      .then((data) => setStations(data.stations));
  }, []);

  // When the chosen station changes, fetch its live trains.
  useEffect(() => {
    if (!station) return;
    setLoading(true);
    fetch(`/api/trains/json?station=${station}`)
    .then((r) => r.json())          // ← gets JSON now
    .then((data) => setTrains(data.trains))
    .finally(() => setLoading(false))
  }, [station]);

  return (
    <>
      <h1 className="page-title">Irish Rail · live times</h1>

      <main className="panel-grid">

        {/* ── left: account, picker, favourites ── */}
        <section className="panel">

          {user ? (
            <div style={{ marginBottom: 16 }}>
              <p className="panel-title">Signed in</p>
              <p style={{ margin: "0 0 6px", fontSize: 13 }}>{user.email}</p>
              <button onClick={signOut}>Sign out</button>
            </div>
          ) : (
            <div style={{ marginBottom: 16 }}>
              <p className="panel-title">Account</p>
              <Link className="btn" href="/login">Sign in</Link>
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 16 }}>
            <label className="panel-title" htmlFor="station">Station</label>
            <select
              id="station"
              value={station}
              onChange={(e) => setStation(e.target.value)}
              style={{ width: "100%" }}
            >
              <option value="">— choose a station —</option>
              {stations.map((s) => (
                <option key={s.code} value={s.code}>{s.name}</option>
              ))}
            </select>
            <button onClick={favouriteSelected} disabled={!station || !user || alreadyFaved}>
              {alreadyFaved ? "★ Saved" : "☆ Save to favourites"}
            </button>
          </div>

          <p className="panel-title">Favourites</p>
          {favourites.length === 0 ? (
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              {user ? "None saved yet." : "Sign in to save stations."}
            </p>
          ) : (
            <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
              {favourites.map((f) => (
                <li
                  key={f.id}
                  style={{ display: "flex", justifyContent: "space-between",
                           alignItems: "center", gap: 6, padding: "3px 0" }}
                >
                  <button className="ghost" onClick={() => setStation(f.station_code)}>
                    {f.station_name}
                  </button>
                  <button className="ghost" onClick={() => removeFavourite(f.id)} title="Remove">
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}

        </section>

        {/* ── middle: map ── */}
        <section className="panel panel-map">
          <Map
            center={[53.3395, -7.61596]}
            markers={stations}
            onSelect={setStation}
            selected={station}
          />
        </section>

        {/* ── right: live times ── */}
        <section className="panel">
          <p className="panel-title">Live times</p>
          {!station ? (
            <p className="muted" style={{ fontSize: 13 }}>Pick a station to see live times.</p>
          ) : (
            <TrainList trains={trains} loading={loading} />
          )}
        </section>

      </main>
    </>
  );
}
