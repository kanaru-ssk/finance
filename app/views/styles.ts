/**
 * クライアント環境のビルドのエントリ。ここから読み込んだ CSS が 1 つの /style.css にまとめられ、
 * Workers Assets から配信される。読み込む順がそのまま CSS の順になる。
 */
import "./global.css";
import ui from "./components/ui.module.css";

// 使われていない CSS Modules はツリーシェイクで消えるので、エントリから export して残す
export const modules = { ui, ...import.meta.glob("./**/*.module.css", { eager: true }) };
