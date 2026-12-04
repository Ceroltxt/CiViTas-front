/**
 * Cliente HTTP do app.
 *
 * Centraliza as chamadas à API, adiciona os cabeçalhos
 * de autenticação e workspace e valida as respostas
 * quando um schema é fornecido.
 *
 * Não utiliza dados fictícios quando a API está indisponível
 * ou não está configurada.
 */

import type { Schema } from "~/utils/validation";

export interface RequestOptions {
  query?: Record<string, unknown>;
  headers?: Record<string, string>;
}

export function useApi() {
  const config = useRuntimeConfig();
  const baseURL = (config.public.apiBase as string | undefined) || "";

  const authToken = useCookie<string | null>("auth_token");
  const workspaceCookie = useCookie<string | null>("active_workspace_id");

  const hasBackend = baseURL.length > 0;

  function getHeaders(
    customHeaders?: Record<string, string>,
  ): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...customHeaders,
    };

    if (authToken.value) {
      headers.Authorization = `Bearer ${authToken.value}`;
    }

    if (workspaceCookie.value) {
      headers["X-Workspace-Id"] = workspaceCookie.value;
    }

    return headers;
  }

  /**
   * Busca um recurso e valida a resposta com o schema.
   */
  async function get<T>(
    path: string,
    schema: Schema<T>,
    _fallback: () => T,
    options: RequestOptions = {},
  ): Promise<T> {
    if (!hasBackend) {
      throw new Error("API não configurada.");
    }

    const raw = await $fetch(path, {
      baseURL,
      query: options.query,
      headers: getHeaders(options.headers),
    });

    return schema.parse(raw, path);
  }

  /**
   * Envia dados via POST para a API.
   */
  async function post<T>(
    path: string,
    body: Record<string, unknown>,
    schema?: Schema<T>,
    _fallback?: () => T,
    options: RequestOptions = {},
  ): Promise<T> {
    if (!hasBackend) {
      throw new Error("API não configurada.");
    }

    const raw = await $fetch(path, {
      method: "POST",
      baseURL,
      body,
      query: options.query,
      headers: getHeaders(options.headers),
      retry: 0,
    });

    if (schema) {
      return schema.parse(raw, path);
    }

    return raw as T;
  }

  /**
   * Envia arquivos usando multipart/form-data.
   * O navegador define automaticamente o Content-Type e o boundary.
   */
  async function postFile<T>(path: string, file: File): Promise<T> {
    if (!hasBackend) {
      throw new Error("API não configurada.");
    }

    const formData = new FormData();
    formData.append("file", file);

    return await $fetch<T>(path, {
      method: "POST",
      baseURL,
      body: formData,
      headers: getHeaders(),
      retry: 0,
    });
  }

  /**
   * Baixa arquivos CSV da API.
   */
  async function downloadCsv(
    path: string,
    query: Record<string, unknown> = {},
    filename = `exportacao-${new Date().toISOString().slice(0, 10)}.csv`,
  ): Promise<void> {
    if (!hasBackend) {
      throw new Error("API não configurada.");
    }

    if (!import.meta.client) {
      throw new Error("O download deve ser realizado no navegador.");
    }

    const blob = await $fetch<Blob>(path, {
      baseURL,
      query,
      headers: getHeaders({ Accept: "text/csv" }),
      responseType: "blob",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  return {
    get,
    post,
    postFile,
    downloadCsv,
    hasBackend,
    baseURL,
  };
}
