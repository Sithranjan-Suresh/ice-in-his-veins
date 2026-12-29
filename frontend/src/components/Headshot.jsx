import { useState } from "react";

// Player photo from the NFL's image host. Falls back to initials if the URL is
// missing or the image fails to load.
export default function Headshot({ player, className = "" }) {
  const [failed, setFailed] = useState(false);

  if (!player.headshot_url || failed) {
    const initials = player.player_name.split(" ").map((w) => w[0]).join("");
    return <span className={`${className} headshot-initials`} aria-hidden="true">{initials}</span>;
  }
  return <img src={player.headshot_url} alt="" className={className} onError={() => setFailed(true)} />;
}
