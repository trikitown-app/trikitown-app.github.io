// Pasa del enlace de invitación en inglés a la app, con el mismo código de grupo (?g=).
// `replace` y no `href`: así «atrás» no devuelve a esta página de paso.
location.replace(`../../${location.search}${location.hash}`);
