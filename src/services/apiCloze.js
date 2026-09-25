import API from "./axios.custom";

export const getClozePassagesAPI = async (filters = {}) => {
  const res = await API.get("/cloze/passages", { params: filters });
  return res.data;
};

export const getClozePassageDetailAPI = async (idClozePassage) => {
  const res = await API.get(`/cloze/passages/${idClozePassage}`);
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
