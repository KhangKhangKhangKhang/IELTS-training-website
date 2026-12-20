import API from "./axios.custom";

// List topics available for a user to practice: default topics + user's own.
// Used by /vocab-daily + /grammar-practice topic-picker screen.
export const getPracticeTopicsAPI = async (idUser) => {
  const res = await API.get(`/topic/practice-list/${idUser}`);
  return res.data;
};

// List VocabSeed assigned to a topic via TopicVocabSeed. Used by Flashcard /
// MCQ / Fill tabs to fetch the curated word list.
export const getTopicSeedsAPI = async (idTopic, idUser) => {
  const res = await API.get(`/topic/${idTopic}/seeds/${idUser}`);
  return res.data;
};

// Admin: list all topics (default + user-owned).
export const getAdminTopicsAPI = async () => {
  const res = await API.get("/admin/topics");
  return res.data;
};

// Admin: create a new default topic.
export const createAdminTopicAPI = async (nameTopic) => {
  const res = await API.post("/admin/topics", { nameTopic });
  return res.data;
};

// Admin: rename a topic.
export const renameAdminTopicAPI = async (idTopic, nameTopic) => {
  const res = await API.patch(`/admin/topics/${idTopic}`, { nameTopic });
  return res.data;
};

// Admin: delete a topic (hard delete).
export const deleteAdminTopicAPI = async (idTopic) => {
  const res = await API.delete(`/admin/topics/${idTopic}`);
  return res.data;
};

// Admin: add a VocabSeed to a topic.
export const addTopicSeedAPI = async (idTopic, idSeed) => {
  const res = await API.post(`/admin/topics/${idTopic}/seeds`, { idSeed });
  return res.data;
};

// Admin: remove a VocabSeed from a topic.
export const removeTopicSeedAPI = async (idTopic, idSeed) => {
  const res = await API.delete(`/admin/topics/${idTopic}/seeds/${idSeed}`);
  return res.data;
};
