# KI-Spielleiter – Stand 0.8

`types.ts` definiert den Adaptervertrag. `src/game/intent.ts` enthält einen lokalen, regelbasierten Intent-Interpreter, der freie Formulierungen ausschließlich auf Aktionen abbildet, die die Engine für den aktuellen Zustand bereits anbietet. Der Offline-Erzähler ist ein deterministischer Fallback, kein generatives Sprachmodell.

Ein externes Modell ist noch nicht verbunden. Die Website wird statisch auf GitHub Pages exportiert. Modellschlüssel dürfen niemals im Browser oder in Build-Artefakten liegen. Für echte Generierung ist ein vertrauenswürdiger Backend-Proxy erforderlich.

**Sicherheitsregel:** Ein Modell darf Erzählung und strukturierte Vorschläge liefern, niemals den kanonischen Spielstand direkt verändern. Jede Aktion wird gegen Schema und Allowlist geprüft und anschließend von der Engine ausgeführt.
