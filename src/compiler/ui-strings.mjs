// Player chrome strings for studioPage({ lang }). English is the source text and the default,
// so an English page is unchanged. A translation maps each English string to its replacement;
// a string missing from a dictionary stays in English. Lesson text is the author's and is never translated.
//
// The runtime functions are embedded with .toString(), so their quoted literals are swapped at build
// time (localizeSource) instead of shipping a dictionary to the browser.

export const UI_STRINGS = {
  "pt-BR": {
    // Page shell
    "{title} interactive stage": "Palco interativo: {title}",
    "Drag to orbit · Scroll to zoom": "Arraste para girar · Role para aproximar",
    "Some internal structures are conceptual reconstructions": "Algumas estruturas internas são reconstruções conceituais",
    "Translucent parts inferred": "Partes translúcidas inferidas",
    "Presentation": "Apresentação",
    "Explore the model": "Explore o modelo",
    "Interactive": "Interativo",
    "Follow the guided steps": "Siga as etapas guiadas",
    "Studio": "Estúdio",
    "Story steps": "Etapas da história",
    "Evidence": "Evidências",
    "Evidence · uncertainty": "Evidências · incerteza",
    "Close": "Fechar",
    "Toggle color theme": "Alternar tema de cores",
    "Switch to light theme": "Mudar para o tema claro",
    "Switch to dark theme": "Mudar para o tema escuro",
    "Light": "Claro",
    "Dark": "Escuro",
    "Toggle narration sound": "Ligar ou desligar o som da narração",
    "Sound": "Som",
    "Muted": "Mudo",
    "Captions (C)": "Legendas (C)",
    // Challenge
    "Now you try": "Agora é sua vez",
    "✓ Verified": "✓ Verificado",
    "Verified with the live simulation.": "Verificado com a simulação ao vivo.",
    "Use the presets or Tune sliders below — verified live.": "Use os cenários ou os controles de Ajustar abaixo — verificado ao vivo.",
    "Continue →": "Continuar →",
    "Finish ✓": "Concluir ✓",
    // Dock
    "Playback and controls": "Reprodução e controles",
    "Previous step": "Etapa anterior",
    "Next step": "Próxima etapa",
    "Play narration": "Reproduzir narração",
    "Pause narration": "Pausar narração",
    "Play": "Reproduzir",
    "Pause": "Pausar",
    "What-if presets": "Cenários predefinidos",
    "Tune": "Ajustar",
    "Challenge": "Desafio",
    "Live simulation controls": "Controles da simulação ao vivo",
    "Reset camera view": "Redefinir a câmera",
    "Reset view": "Redefinir vista",
    // Evidence dialog
    "Step ": "Etapa ",
    " · Values at opening": " · Valores ao abrir",
    "challenge goal": "meta do desafio",
    "Applies to ": "Aplica-se a ",
    "label ": "rótulo ",
    " · current ": " · atual ",
    " · target ": " · meta ",
    "unavailable": "indisponível",
    " and ": " e ",
    "Source due for recheck since ": "Fonte a reconferir desde ",
    "Reference cases (": "Casos de referência (",
    " · should pass": " · deve passar",
    " · should fail": " · deve falhar",
    "Model limits": "Limites do modelo",
  },
};

/** Returns a translator for `lang` ("en" by default). Throws a RangeError for an unknown language. */
export function uiStrings(lang = "en") {
  if (lang === "en") return (s) => s;
  const dict = UI_STRINGS[lang];
  if (!dict) throw new RangeError(`studioPage: unknown lang "${lang}". Use "en" or one of: ${Object.keys(UI_STRINGS).join(", ")}.`);
  return (s) => dict[s] ?? s;
}

/** Swaps every quoted English literal in embedded runtime source for its translation. */
export function localizeSource(src, lang = "en") {
  const dict = UI_STRINGS[lang];
  if (!dict) return src;
  return Object.entries(dict).reduce((out, [en, tr]) => out.replaceAll(JSON.stringify(en), JSON.stringify(tr)), src);
}
