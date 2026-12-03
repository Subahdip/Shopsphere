import api from "./api";

export async function fetchMyEmiApplications({ page = 1, limit = 10 } = {}) {
  const { data } = await api.get("/emi-applications/my", {
    params: { page, limit },
  });
  return data;
}

export async function fetchMyEmiApplicationById(id) {
  const { data } = await api.get(`/emi-applications/${encodeURIComponent(id)}`);
  return data.application;
}

export async function resubmitEmiApplication(id, formData) {
  const { data } = await api.patch(
    `/emi-applications/${encodeURIComponent(id)}/resubmit`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return data;
}

export async function fetchAdminEmiStats() {
  const { data } = await api.get("/admin/emi-applications/stats");
  return data;
}

export async function fetchAdminEmiApplications({
  q = "",
  status = "",
  sort = "newest",
  page = 1,
  limit = 10,
} = {}) {
  const { data } = await api.get("/admin/emi-applications", {
    params: { q, status, sort, page, limit },
  });
  return data;
}

export async function fetchAdminEmiApplicationById(id) {
  const { data } = await api.get(
    `/admin/emi-applications/${encodeURIComponent(id)}`
  );
  return data.application;
}

export async function updateAdminEmiApplicationStatus(
  id,
  { status, message = "" }
) {
  const { data } = await api.patch(
    `/admin/emi-applications/${encodeURIComponent(id)}/status`,
    { status, message }
  );
  return data;
}

export async function fetchAdminDocumentBlobUrl(id, field) {
  const response = await api.get(
    `/admin/emi-applications/${encodeURIComponent(id)}/documents/${encodeURIComponent(field)}`,
    { responseType: "blob" }
  );
  const blobUrl = URL.createObjectURL(response.data);
  return {
    url: blobUrl,
    mimeType: response.data.type || "application/octet-stream",
  };
}
