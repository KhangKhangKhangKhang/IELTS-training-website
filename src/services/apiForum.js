import API from "./axios.custom";
import Cookies from "js-cookie";

const resolveCurrentUserId = (idUser) => {
  if (idUser) return idUser;

  try {
    const rawUser = Cookies.get("user");
    if (!rawUser) return null;
    const parsed = JSON.parse(rawUser);
    return parsed?.idUser || null;
  } catch {
    return null;
  }
};

const buildDeleteConfig = (idUser) => {
  const resolvedUserId = resolveCurrentUserId(idUser);
  if (!resolvedUserId) return undefined;
  return {
    data: {
      idUser: resolvedUserId,
    },
  };
};

//Get
export const getAllThreadAPI = async () => {
  const res = await API.get("/forum-threads/get-all-forum-threads");
  return res.data;
};

export const getThreadByIdAPI = async (id) => {
  const res = await API.get(`/forum-threads/get-forumThread/${id}`);
  return res.data;
};

export const getPostByThreadAPI = async (idForumThreads, idUser) => {
  const res = await API.get(
    `/forum-post/get-all-forum-post-byIdForumThread/${idForumThreads}/${idUser}`
  );
  return res.data;
};

export const getPostByIdAPI = async (idForumPost, idUser) => {
  const res = await API.get(
    `/forum-post/get-forum-post/${idForumPost}/${idUser}`
  );
  return res.data;
};

export const getPostsByUserAPI = async (idUser) => {
  const res = await API.get(`/forum-post/posts-by-user/${idUser}`);
  return res.data;
};

export const getModerationQueueAPI = async (idUser) => {
  const resolved = resolveCurrentUserId(idUser);
  if (!resolved) {
    throw new Error("Missing user ID for moderation queue");
  }
  const res = await API.get(`/forum-post/moderation-queue/${resolved}`);
  return res.data;
};

export const getModerationHistoryAPI = async (idUser) => {
  const resolved = resolveCurrentUserId(idUser);
  if (!resolved) {
    throw new Error("Missing user ID for moderation history");
  }
  const res = await API.get(`/forum-post/moderation-history/${resolved}`);
  return res.data;
};

export const getAllCommentsByPostAPI = async (idForumPost, idUser) => {
  const resolved = resolveCurrentUserId(idUser);
  const qs = resolved ? `?idUser=${encodeURIComponent(resolved)}` : "";
  const res = await API.get(
    `/forum-comment/get-all-by-idForumPost/${idForumPost}${qs}`
  );
  return res.data;
};

//Post
export const createThreadAPI = async (data) => {
  const res = await API.post("/forum-threads/create-forum-threads", data);
  return res.data;
};

export const createPostAPI = async (formData) => {
  const res = await API.post("/forum-post/create-forum-post", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const createCommentAPI = async (data) => {
  const res = await API.post("/forum-comment/create-forum-comment", data);
  return res.data;
};

export const togglePostLikeAPI = async (data) => {
  const res = await API.post("/forum-post-likes/toggle", data);
  return res.data;
};

export const toggleCommentLikeAPI = async (data) => {
  const res = await API.post("/forum-comment-likes/toggle", data);
  return res.data;
};

//patch
export const updateThreadAPI = async (idForumThreads, data) => {
  const res = await API.patch(
    `/forum-threads/update-forum-thread/${idForumThreads}`,
    data
  );
  return res.data;
};

export const updatePostAPI = async (idForumPost, formData) => {
  const res = await API.patch(
    `/forum-post/update-forum-post/${idForumPost}`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );
  return res.data;
};

export const reviewForumPostAPI = async (idForumPost, data) => {
  const res = await API.patch(`/forum-post/moderation-review/${idForumPost}`, data);
  return res.data;
};

export const updateCommentAPI = async (idForumComment, data) => {
  const res = await API.patch(
    `/forum-comment/update-forum-comment/${idForumComment}`,
    data
  );
  return res.data;
};

//delete
export const deleteThreadAPI = async (idForumThreads, idUser) => {
  const res = await API.delete(
    `/forum-threads/delete-forum-thread/${idForumThreads}`,
    buildDeleteConfig(idUser)
  );
  return res.data;
};

export const deletePostAPI = async (idForumPost, idUser) => {
  const res = await API.delete(
    `/forum-post/delete-forum-post/${idForumPost}`,
    buildDeleteConfig(idUser)
  );
  return res.data;
};

export const moderatorDeletePostAPI = async (idForumPost, idUser, note) => {
  const resolved = resolveCurrentUserId(idUser);
  const config = resolved
    ? { data: { idUser: resolved, note: note?.trim() || undefined } }
    : undefined;
  const res = await API.delete(
    `/forum-post/moderator-delete-forum-post/${idForumPost}/${resolved}`,
    config
  );
  return res.data;
};

export const deleteCommentAPI = async (idForumComment, idUser) => {
  const res = await API.delete(
    `/forum-comment/delete-forum-comment/${idForumComment}`,
    buildDeleteConfig(idUser)
  );
  return res.data;
};
