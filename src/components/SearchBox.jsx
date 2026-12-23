export function SearchBox({ value, onChange }) {
  return (
    <div className="search-box" role="search">
      <input
        type="text"
        inputMode="search"
        enterKeyHint="search"
        className="search-box__input"
        aria-label="Buscar restaurante"
        placeholder="Buscar por nome, tipo ou bairro"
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
