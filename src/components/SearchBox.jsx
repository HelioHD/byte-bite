export function SearchBox({ value, onChange }) {
  return (
    <div className="search-box" role="search">
      <svg className="search-box__icon" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M8 2h6v3H8zM5 5h3v3H5zM14 5h3v3h-3zM2 8h3v6H2zM17 8h3v6h-3zM5 14h3v3H5zM14 14h3v3h-3zM8 17h6v3H8zM17 17h3v3h-3zM20 20h3v3h-3z" />
      </svg>
      <input
        type="text"
        inputMode="search"
        enterKeyHint="search"
        className="search-box__input"
        aria-label="Buscar restaurante"
        placeholder="Nome, tipo ou bairro"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
      {value ? (
        <button type="button" className="search-box__clear" onClick={() => onChange("")} aria-label="Limpar busca">
          ×
        </button>
      ) : null}
    </div>
  );
}
