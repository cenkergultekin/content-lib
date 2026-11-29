"use client";

import { SocialIcon } from "./social-icon";
import { Modal } from "./ui";

export function InstagramConnectionError({ result, onClose }: { result: string; onClose: () => void }) {
  const title = "Instagram couldn’t connect";
  const message = result === "denied" ? "To connect your account, choose Allow on Instagram."
    : result === "scopes" ? "Instagram didn’t grant permission to publish. Try again and allow publishing."
    : "We’re working on the Instagram connection. Please try again later.";

  return <Modal className="instagram-connection-modal" label={title} onClose={onClose}>
    <SocialIcon platform="instagram" />
    <h2>{title}</h2>
    <p className="note">{message}</p>
    <div className="acts"><button autoFocus type="button" className="btn heat" onClick={onClose}>Got it</button></div>
  </Modal>;
}
