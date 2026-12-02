import { useRef } from 'react';

// Etat des filtres porte par la page (Decouvrir) : { query, governorate, category, priceMax }
export default function SearchPanel({ filtres, onFiltres, onSearch }) {
  const { query, governorate, category, priceMax } = filtres;
  const setQuery = (query) => onFiltres({ query });
  const setGovernorate = (governorate) => onFiltres({ governorate });
  const setCategory = (category) => onFiltres({ category });
  const setPriceMax = (v) => onFiltres({ priceMax: Number(v) });
  const searchRef = useRef(null);

  // Remplit le champ puis lui donne le focus (comme setQuickTag du site d'origine)
  const setQuickTag = (tag) => {
    setQuery(tag);
    if (searchRef.current) searchRef.current.focus();
  };

  // Applique les filtres : fait defiler jusqu'a la liste des evenements
  const handleSubmit = (event) => {
    event.preventDefault();
    onSearch();
  };

  return (
    <div className="relative z-20 w-full bg-surface-container/95 backdrop-blur-2xl p-space-md sm:p-space-lg rounded-[2rem] shadow-[0_16px_48px_rgba(0,0,0,0.6)]">
    <form className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-space-sm items-center" onSubmit={handleSubmit}>
    <div className="lg:col-span-4 flex items-center bg-surface-container-lowest px-space-md py-space-sm rounded-xl focus-within:ring-1 focus-within:ring-tertiary">
    <span className="material-symbols-outlined text-tertiary mr-space-sm">search</span>
    <div className="w-full">
    <label className="block font-label-sm text-label-sm text-outline" htmlFor="search-input">Mot-clé ou thème</label>
    <input className="w-full bg-transparent text-on-surface font-body-sm text-body-sm placeholder:text-outline focus:outline-none" id="search-input" ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ex: Hackathon, Festival, CleanUp..." type="text"/>
    </div>
    </div>
    <div className="lg:col-span-3 flex items-center bg-surface-container-lowest px-space-md py-space-sm rounded-xl focus-within:ring-1 focus-within:ring-tertiary">
    <span className="material-symbols-outlined text-secondary mr-space-sm">location_on</span>
    <div className="w-full">
    <label className="block font-label-sm text-label-sm text-outline" htmlFor="governorate-select">Gouvernorat</label>
    <select className="w-full bg-surface-container-lowest text-on-surface font-body-sm text-body-sm focus:outline-none cursor-pointer" id="governorate-select" value={governorate} onChange={(e) => setGovernorate(e.target.value)}>
    <option value="all">Tous les 24 gouvernorats</option>
    <option value="tunis">Tunis (Grand Tunis)</option>
    <option value="ariana">Ariana</option>
    <option value="ben_arous">Ben Arous</option>
    <option value="manouba">La Manouba</option>
    <option value="sousse">Sousse</option>
    <option value="sfax">Sfax</option>
    <option value="nabeul">Nabeul / Hammamet</option>
    <option value="bizerte">Bizerte</option>
    <option value="monastir">Monastir</option>
    <option value="medenine">Médenine / Djerba</option>
    <option value="kairouan">Kairouan</option>
    <option value="gabes">Gabès</option>
    </select>
    </div>
    </div>
    <div className="lg:col-span-3 flex items-center bg-surface-container-lowest px-space-md py-space-sm rounded-xl focus-within:ring-1 focus-within:ring-tertiary">
    <span className="material-symbols-outlined text-primary mr-space-sm">category</span>
    <div className="w-full">
    <label className="block font-label-sm text-label-sm text-outline" htmlFor="category-select">Catégorie</label>
    <select className="w-full bg-surface-container-lowest text-on-surface font-body-sm text-body-sm focus:outline-none cursor-pointer" id="category-select" value={category} onChange={(e) => setCategory(e.target.value)}>
    <option value="all">Toutes catégories</option>
    <option value="tech">Tech, IA &amp; Hackathons</option>
    <option value="music">Culture, Musique &amp; Arts</option>
    <option value="volontariat">Volontariat &amp; Écologie</option>
    <option value="business">Conférences &amp; Startups</option>
    <option value="gaming">Gaming &amp; E-Sport</option>
    </select>
    </div>
    </div>
    <div className="lg:col-span-2 flex items-center">
    <button className="w-full h-full min-h-[52px] flex items-center justify-center gap-space-xs px-space-md py-space-sm rounded-full bg-tertiary-container hover:bg-tertiary text-white font-label-lg text-label-lg font-bold shadow-[0_0_16px_rgba(76,215,246,0.4)] hover:brightness-110 active:scale-95 transition-all cursor-pointer" type="submit">Filtrer</button>
    </div>
    </form>
    <div className="mt-space-md pt-space-sm flex flex-col md:flex-row items-center justify-between gap-space-md bg-surface-container-high/40 p-space-sm rounded-lg">
    <div className="flex flex-wrap items-center gap-space-xs">
        <button className="px-space-sm py-1 rounded-full bg-surface-container text-tertiary hover:bg-surface-bright font-label-sm text-label-sm transition-colors" onClick={() => setQuickTag('Gratuit')}>100% Gratuit</button>
    <button className="px-space-sm py-1 rounded-full bg-surface-container text-secondary hover:bg-surface-bright font-label-sm text-label-sm transition-colors" onClick={() => setQuickTag('Ce Week-end')}>Ce week-end</button>
    <button className="px-space-sm py-1 rounded-full bg-surface-container text-primary hover:bg-surface-bright font-label-sm text-label-sm transition-colors" onClick={() => setQuickTag('ENICarthage')}>Campus</button>
    <button className="px-space-sm py-1 rounded-full bg-surface-container text-on-surface hover:bg-surface-bright font-label-sm text-label-sm transition-colors" onClick={() => setQuickTag('Certifié')}>Billets QR</button>
    </div>
    <div className="flex items-center gap-space-sm w-full md:w-auto">
    <span className="font-label-sm text-label-sm text-outline whitespace-nowrap">Budget max :</span>
    <input className="w-32 accent-primary cursor-pointer" id="price-range" max="120" min="0" onChange={(e) => setPriceMax(e.target.value)} step="5" type="range" value={priceMax}/>
    <span className="font-label-md text-label-md text-primary font-bold min-w-[60px]" id="price-val">{priceMax} TND</span>
    </div>
    </div>
    </div>
  );
}
