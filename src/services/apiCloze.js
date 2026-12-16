import API from "./axios.custom";

export const getClozePassagesAPI = async (filters = {}) => {
  const res = await API.get("/cloze/passages", { params: filters });
  return res.data;
};

export const getClozePassageDetailAPI = async (idClozePassage) => {
  const res = await API.get(`/cloze/passages/${idClozePassage}`);
  return res.data;
};

// Admin: list with full blanks (correctAnswer / idVocabSeed included).
// The public /cloze/passages list strips those for student safety.
export const getAdminClozePassagesAPI = async (filters = {}) => {
  const res = await API.get("/admin/cloze/passages", { params: filters });
  return res.data;
};

export const getAdminClozePassageDetailAPI = async (idClozePassage) => {
  const res = await API.get(`/admin/cloze/passages/${idClozePassage}`);
  return res.data;
};

export const startClozeAttemptAPI = async (idClozePassage) => {
  const res = await API.post("/cloze/attempts", { idClozePassage });
  return res.data;
};

export const submitClozeAttemptAPI = async (idClozeAttempt, answers) => {
  const res = await API.post(`/cloze/attempts/${idClozeAttempt}/submit`, { answers });
  return res.data;
};

export const getClozeAttemptAPI = async (idClozeAttempt) => {
  const res = await API.get(`/cloze/attempts/${idClozeAttempt}`);
  return res.data;
};

// Admin: create a new cloze passage (multipart FormData).
// dto shape: { title, passageText, difficulty, idTopic, blanks: BlankInput[], imageFile?, imageUrl? }
export const createAdminClozePassageAPI = async (dto) => {
  const form = new FormData();
  form.append("title", dto.title);
  form.append("passageText", dto.passageText);
  form.append("difficulty", String(dto.difficulty ?? 1));
  if (dto.idTopic) form.append("idTopic", dto.idTopic);
  form.append("blanks", JSON.stringify(dto.blanks ?? []));
  if (dto.imageFile) {
    form.append("imageUrl", dto.imageFile);
  } else if (dto.imageUrl) {
    form.append("imageUrl", dto.imageUrl);
  }
  const res = await API.post("/admin/cloze/passages", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

// Admin: update an existing cloze passage (multipart FormData, imageFile optional).
// dto shape: { title?, passageText?, difficulty?, idTopic?, blanks?, imageFile? | imageUrl? | imageRemoved? }
export const updateAdminClozePassageAPI = async (idClozePassage, dto) => {
  const form = new FormData();
  if (dto.title !== undefined) form.append("title", dto.title);
  if (dto.passageText !== undefined) form.append("passageText", dto.passageText);
  if (dto.difficulty !== undefined) form.append("difficulty", String(dto.difficulty));
  if (dto.idTopic !== undefined) form.append("idTopic", dto.idTopic);
  if (dto.blanks !== undefined) form.append("blanks", JSON.stringify(dto.blanks));
  if (dto.imageRemoved) {
    form.append("imageRemoved", "true");
  } else if (dto.imageFile) {
    form.append("imageUrl", dto.imageFile);
  } else if (dto.imageUrl !== undefined) {
    form.append("imageUrl", dto.imageUrl);
  }
  const res = await API.patch(`/admin/cloze/passages/${idClozePassage}`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

// Admin: soft-delete a cloze passage (sets isActive=false).
export const deleteAdminClozePassageAPI = async (idClozePassage) => {
  const res = await API.delete(`/admin/cloze/passages/${idClozePassage}`);
  return res.data;
};
