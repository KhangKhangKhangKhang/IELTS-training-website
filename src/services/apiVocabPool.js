import API from "./axios.custom";

export const createVocabSeedAPI = async (data) => {
  const res = await API.post("/vocab-pool/create", data);
  return res.data;
};

export const listVocabSeedsAPI = async (params = {}) => {
  const res = await API.get("/vocab-pool/list", { params });
  return res.data;
};

export const updateVocabSeedAPI = async (idSeed, payload) => {
  const res = await API.patch(`/vocab-pool/update/${idSeed}`, payload);
  return res.data;
};

export const deleteVocabSeedAPI = async (idSeed) => {
  const res = await API.delete(`/vocab-pool/delete/${idSeed}`);
  return res.data;
};

export const toggleVerifyVocabSeedAPI = async (idSeed) => {
  const res = await API.patch(`/vocab-pool/verify/${idSeed}`);
  return res.data;
};