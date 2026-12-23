import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { Geolocation } from "@capacitor/geolocation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ClosedTag } from "../components/ClosedTag";
import { SearchBox } from "../components/SearchBox";
import { searchReviews } from "../data/searchReviews";
import { checkToken, publishDraft } from "./githubPublisher";
import { draftFromReview, draftFromWishlist, emptyDraft, ratingOptionsFor, validateDraft } from "./reviewDraft";
import { forgetToken, hasToken, readToken, saveToken } from "./tokenStore";

const DRAFT_KEY = "byteBite.draft";
const EDIT_DRAFT_KEY = "byteBite.editDraft";
const PHOTO_MAX_SIDE = 1280;
const TOKEN_URL = "https://github.com/settings/personal-access-tokens/new";

function loadDraft() {
  try {
    return { ...emptyDraft(), ...JSON.parse(localStorage.getItem(DRAFT_KEY)) };
  } catch {
    return emptyDraft();
  }
}

function loadEditDraft(place) {
  try {
    const saved = JSON.parse(localStorage.getItem(EDIT_DRAFT_KEY));
    if (saved?.sourceId === place.id) return { ...draftFromReview(place), ...saved };
  } catch {
    // An unreadable draft just means starting from the published review.
  }
  return draftFromReview(place);
}

function storeDraft(key, draft) {
  try {
    localStorage.setItem(key, JSON.stringify(draft));
  } catch {
    localStorage.setItem(key, JSON.stringify({ ...draft, photo: null }));
  }
}

function isUnchanged(draft, place) {
  return JSON.stringify(draft) === JSON.stringify(draftFromReview(place));
}

// Re-encoding through a canvas shrinks the photo and drops its EXIF, GPS included.
function toJpeg(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      const jpeg = canvas.toDataURL("image/jpeg", 0.82);
      resolve({ dataUrl: jpeg, base64: jpeg.slice(jpeg.indexOf(",") + 1) });
    };
    image.onerror = () => reject(new Error("Não consegui abrir essa foto."));
    image.src = dataUrl;
  });
}

function TokenSetup({ onSaved }) {
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSave(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await checkToken(token.trim());
      await saveToken(token.trim());
      setToken("");
      onSaved();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin__card" onSubmit={handleSave}>
      <h3 className="admin__title">Conectar ao GitHub</h3>
      <ol className="admin__steps">
        <li>
          Cria um token <strong>fine-grained</strong> em{" "}
          <a href={TOKEN_URL} target="_blank" rel="noreferrer">
            github.com/settings/personal-access-tokens
          </a>
          .
        </li>
        <li>
          Repository access: <strong>Only select repositories → byte-bite</strong>.
        </li>
        <li>
          Permissions: <strong>Contents → Read and write</strong>. Mais nada.
        </li>
        <li>Copia o token e cola aqui. Ele fica guardado no celular e só sai com a tua digital.</li>
      </ol>
      <label className="admin__field">
        <span>Token</span>
        <input
          type="password"
          autoComplete="off"
          value={token}
          onChange={(event) => setToken(event.target.value)}
          placeholder="github_pat_..."
        />
      </label>
      {error ? <p className="admin__error">{error}</p> : null}
      <div className="admin__actions">
        <button type="submit" className="admin__btn" disabled={busy || !token.trim()}>
          {busy ? "Conferindo..." : "Salvar token"}
        </button>
      </div>
    </form>
  );
}

function ReviewForm({ reviews, editing, onPublished, onManageToken }) {
  const draftKey = editing ? EDIT_DRAFT_KEY : DRAFT_KEY;
  const [draft, setDraft] = useState(() => (editing ? loadEditDraft(editing) : loadDraft()));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ busy: false, message: "", error: "" });

  const unchanged = Boolean(editing) && isUnchanged(draft, editing);

  // An untouched edit is not kept, so reopening it always starts from what is published.
  useEffect(() => {
    if (unchanged) localStorage.removeItem(draftKey);
    else storeDraft(draftKey, draft);
  }, [draft, draftKey, unchanged]);

  const wishlist = useMemo(() => reviews.filter((item) => item.status === "wishlist"), [reviews]);
  const categories = useMemo(() => [...new Set(reviews.map((item) => item.category))].sort(), [reviews]);
  const neighborhoods = useMemo(
    () => [...new Set(reviews.map((item) => item.neighborhood))].sort(),
    [reviews]
  );
  const source = editing || (draft.sourceId ? wishlist.find((item) => item.id === draft.sourceId) : null);
  const shownPhoto = draft.photo?.dataUrl || editing?.imageUrl;

  function setField(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  const update = (field) => (event) => setField(field, event.target.value);

  function chooseSource(event) {
    const place = wishlist.find((item) => item.id === event.target.value);
    setErrors({});
    setDraft((current) => {
      const next = place ? draftFromWishlist(place) : emptyDraft();
      return { ...next, rating: current.rating, review: current.review, photo: current.photo };
    });
  }

  async function takePhoto() {
    try {
      const photo = await Camera.getPhoto({
        source: CameraSource.Prompt,
        resultType: CameraResultType.DataUrl,
        quality: 90,
        correctOrientation: true,
        promptLabelHeader: "Foto do lugar",
        promptLabelPhoto: "Escolher da galeria",
        promptLabelPicture: "Tirar foto",
        promptLabelCancel: "Cancelar",
      });
      const jpeg = await toJpeg(photo.dataUrl);
      setField("photo", jpeg);
    } catch (failure) {
      if (!/cancel/i.test(failure.message)) {
        setStatus({ busy: false, message: "", error: failure.message });
      }
    }
  }

  async function locate() {
    setStatus({ busy: true, message: "Pegando o GPS...", error: "" });
    try {
      const position = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20000 });
      const { latitude, longitude } = position.coords;
      setField("coordinates", { lat: latitude, lng: longitude });
      setStatus({ busy: false, message: "", error: "" });
    } catch (failure) {
      const message = /disabled|not enabled/i.test(failure.message)
        ? "Liga a localização do celular e tenta de novo."
        : "Não consegui o GPS. Confere a permissão de localização do app.";
      setStatus({ busy: false, message: "", error: message });
    }
  }

  async function publish(event) {
    event.preventDefault();
    const found = validateDraft(draft, { requirePhoto: !draft.sourceId, currentRating: editing?.rating });
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setStatus({ busy: false, message: "", error: "Falta preencher algumas coisas aí em cima." });
      return;
    }

    setStatus({ busy: true, message: "Publicando...", error: "" });
    try {
      const token = await readToken();
      const result = await publishDraft(token, draft);
      localStorage.removeItem(draftKey);
      onPublished(result, draft.photo?.dataUrl);
    } catch (failure) {
      setStatus({ busy: false, message: "", error: failure.message });
    }
  }

  function discard() {
    setDraft(editing ? draftFromReview(editing) : emptyDraft());
    setErrors({});
    setStatus({ busy: false, message: "", error: "" });
  }

  const fieldError = (field) => (errors[field] ? <small className="admin__field-error">{errors[field]}</small> : null);

  return (
    <form className="admin__card" onSubmit={publish} noValidate>
      <h3 className="admin__title">{editing ? "Editar review" : "Postar review"}</h3>

      {editing ? (
        <label className="admin__check">
          <input
            type="checkbox"
            checked={draft.closed}
            onChange={(event) => setField("closed", event.target.checked)}
          />
          <span>Esse lugar fechou (mostra a tag FECHADO)</span>
        </label>
      ) : (
        <label className="admin__field">
          <span>Lugar</span>
          <select value={draft.sourceId || ""} onChange={chooseSource}>
            <option value="">Lugar novo</option>
            {wishlist.length > 0 ? (
              <optgroup label="Da lista Quero ir">
                {wishlist.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </optgroup>
            ) : null}
          </select>
        </label>
      )}

      <label className="admin__field">
        <span>Nome</span>
        <input value={draft.name} onChange={update("name")} readOnly={Boolean(source) && !editing} />
        {fieldError("name")}
      </label>

      <div className="admin__row">
        <label className="admin__field">
          <span>Tipo</span>
          <input list="admin-categories" value={draft.category} onChange={update("category")} />
          {fieldError("category")}
        </label>
        <label className="admin__field">
          <span>Bairro</span>
          <input list="admin-neighborhoods" value={draft.neighborhood} onChange={update("neighborhood")} />
          {fieldError("neighborhood")}
        </label>
      </div>
      <datalist id="admin-categories">
        {categories.map((item) => (
          <option key={item} value={item} />
        ))}
      </datalist>
      <datalist id="admin-neighborhoods">
        {neighborhoods.map((item) => (
          <option key={item} value={item} />
        ))}
      </datalist>

      <fieldset className="admin__field admin__rating">
        <legend>Nota</legend>
        <div className="admin__rating-options">
          {ratingOptionsFor(editing?.rating).map((value) => (
            <button
              key={value}
              type="button"
              className={`category-chip ${Number(draft.rating) === value ? "category-chip--active" : ""}`}
              aria-pressed={Number(draft.rating) === value}
              onClick={() => setField("rating", value)}
            >
              {value}
            </button>
          ))}
        </div>
        {fieldError("rating")}
      </fieldset>

      <label className="admin__field">
        <span>Descrição (curtinha)</span>
        <input value={draft.description} onChange={update("description")} />
      </label>

      <label className="admin__field">
        <span>Review</span>
        <textarea rows={7} value={draft.review} onChange={update("review")} />
        {fieldError("review")}
      </label>

      <div className="admin__field">
        <span>Foto{source ? " (opcional, troca a atual)" : ""}</span>
        {shownPhoto ? (
          <img className="admin__photo" src={shownPhoto} alt={draft.photo ? "Foto escolhida" : "Foto atual"} />
        ) : null}
        <button type="button" className="admin__btn admin__btn--outline" onClick={takePhoto}>
          {shownPhoto ? "Trocar foto" : "Tirar ou escolher foto"}
        </button>
        {fieldError("photo")}
      </div>

      <div className="admin__field">
        <span>Localização</span>
        {draft.coordinates ? (
          <p className="admin__coords">
            {Number(draft.coordinates.lat).toFixed(6)}, {Number(draft.coordinates.lng).toFixed(6)}
          </p>
        ) : null}
        <button type="button" className="admin__btn admin__btn--outline" onClick={locate} disabled={status.busy}>
          {draft.coordinates ? "Usar meu GPS de novo" : "Usar minha localização"}
        </button>
        {fieldError("coordinates")}
      </div>

      {status.message ? <p className="admin__note">{status.message}</p> : null}
      {status.error ? <p className="admin__error">{status.error}</p> : null}

      <div className="admin__actions">
        <button type="button" className="admin__btn admin__btn--outline" onClick={discard} disabled={status.busy}>
          {editing ? "Desfazer" : "Limpar"}
        </button>
        <button type="submit" className="admin__btn" disabled={status.busy || unchanged}>
          {editing ? "Salvar edição" : "Publicar"}
        </button>
      </div>
      <button type="button" className="admin__link" onClick={onManageToken}>
        Trocar ou apagar o token do GitHub
      </button>
    </form>
  );
}

function ModeSwitch({ mode, onChange }) {
  const modes = [
    ["new", "Postar novo"],
    ["edit", "Editar review"],
  ];
  return (
    <div className="admin__modes" role="group" aria-label="O que fazer">
      {modes.map(([value, label]) => (
        <button
          key={value}
          type="button"
          className={`category-chip ${mode === value ? "category-chip--active" : ""}`}
          aria-pressed={mode === value}
          onClick={() => onChange(value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function EditPicker({ reviews, onPick }) {
  const [query, setQuery] = useState("");
  const matches = useMemo(
    () =>
      searchReviews(
        reviews.filter((item) => item.status === "visited"),
        query
      ).sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    [reviews, query]
  );

  return (
    <div className="admin__card">
      <h3 className="admin__title">Qual review?</h3>
      <SearchBox value={query} onChange={setQuery} />
      {matches.length === 0 ? <p>Nenhum review encontrado.</p> : null}
      <ul className="admin__picker">
        {matches.map((item) => (
          <li key={item.id}>
            <button type="button" className="admin__pick" onClick={() => onPick(item.id)}>
              <span>
                {item.name} {item.closed ? <ClosedTag /> : null}
              </span>
              <small>
                {item.neighborhood} · {item.rating}/5
              </small>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TokenManager({ onChange, onBack }) {
  const [error, setError] = useState("");

  async function handleForget() {
    try {
      await forgetToken();
      onChange();
    } catch (failure) {
      setError(failure.message);
    }
  }

  return (
    <div className="admin__card">
      <h3 className="admin__title">Token do GitHub</h3>
      <p>
        Apagar tira o token do celular. Pra cortar o acesso de vez, revoga ele também em github.com → Settings →
        Developer settings → Personal access tokens.
      </p>
      {error ? <p className="admin__error">{error}</p> : null}
      <div className="admin__actions">
        <button type="button" className="admin__btn admin__btn--outline" onClick={onBack}>
          Voltar
        </button>
        <button type="button" className="admin__btn admin__btn--danger" onClick={handleForget}>
          Apagar token
        </button>
      </div>
    </div>
  );
}

function Published({ result, edited, onAnother, onClose }) {
  return (
    <div className="admin__card">
      <h3 className="admin__title">{edited ? "Review atualizado!" : "Publicado!"}</h3>
      <p>
        <strong>{result.entry.name}</strong> já está no app. O site leva uns 2 minutos pra atualizar.
      </p>
      <p>
        <a href={result.commitUrl} target="_blank" rel="noreferrer">
          Ver o commit no GitHub
        </a>
      </p>
      <div className="admin__actions">
        <button type="button" className="admin__btn admin__btn--outline" onClick={onAnother}>
          {edited ? "Editar outro" : "Postar outro"}
        </button>
        <button type="button" className="admin__btn" onClick={onClose}>
          Ver no app
        </button>
      </div>
    </div>
  );
}

export function AdminPanel({ reviews, initialEditId, onClose, onPublished }) {
  const [screen, setScreen] = useState("loading");
  const [result, setResult] = useState(null);
  const [mode, setMode] = useState(initialEditId ? "edit" : "new");
  const [editId, setEditId] = useState(initialEditId);
  const editing = mode === "edit" ? reviews.find((item) => item.id === editId) : null;

  function changeMode(next) {
    setMode(next);
    setEditId(null);
  }

  useEffect(() => {
    hasToken().then((saved) => setScreen(saved ? "form" : "setup"));
  }, []);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // A history entry lets Android's back button close the panel instead of leaving the app.
  useEffect(() => {
    if (window.history.state?.adminPanel !== true) {
      window.history.pushState({ adminPanel: true }, "");
    }
    const handleBack = () => onCloseRef.current();
    window.addEventListener("popstate", handleBack);
    return () => window.removeEventListener("popstate", handleBack);
  }, []);

  function close() {
    window.history.back();
  }

  function handlePublished(published, photoDataUrl) {
    onPublished(published, photoDataUrl);
    setResult(published);
    setScreen("done");
  }

  return (
    <div className="admin" role="dialog" aria-modal="true" aria-label="Postar review">
      <div className="admin__bar">
        <h2 className="admin__heading">Byte &amp; Bite · admin</h2>
        <button type="button" className="admin__close" onClick={close} aria-label="Fechar">
          ×
        </button>
      </div>
      <div className="admin__body">
        {screen === "loading" ? <p className="admin__note admin__note--dark">Carregando...</p> : null}
        {screen === "setup" ? (
          <TokenSetup onSaved={() => setScreen("form")} />
        ) : null}
        {screen === "form" ? (
          <>
            <ModeSwitch mode={mode} onChange={changeMode} />
            {mode === "edit" && !editing ? (
              <EditPicker reviews={reviews} onPick={setEditId} />
            ) : (
              <ReviewForm
                key={editing?.id || "new"}
                reviews={reviews}
                editing={editing}
                onPublished={handlePublished}
                onManageToken={() => setScreen("token")}
              />
            )}
          </>
        ) : null}
        {screen === "token" ? (
          <TokenManager onChange={() => setScreen("setup")} onBack={() => setScreen("form")} />
        ) : null}
        {screen === "done" && result ? (
          <Published
            result={result}
            edited={mode === "edit"}
            onAnother={() => {
              setEditId(null);
              setScreen("form");
            }}
            onClose={close}
          />
        ) : null}
      </div>
    </div>
  );
}
