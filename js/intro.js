  /* интро включаем только если есть JS и нет prefers-reduced-motion */
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.body.classList.add("intro");
  }