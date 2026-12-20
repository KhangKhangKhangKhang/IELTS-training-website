import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Spin, message } from "antd";
import { useAuth } from "@/context/authContext";
import { IELTSGrammarManagement } from "@/components/magicpath/ielts-grammar-management/IELTSGrammarManagement";
import { GrammarLessonEditorModal } from "./GrammarLessonEditorModal";
import { resolveGrammarCategoryCount } from "@/lib/grammarCategories";
import {
  normalizeCommonMistakes,
  normalizeExamples,
} from "@/lib/grammarLesson";
import {
  getAllGrammarAPI,
  getGrammarCategoriesUserAPI,
  createGrammarCategoriesAPI,
  createGrammarWithoutCategoryAPI,
  updateGrammarAPI,
  deleteGrammarAPI,
  addGrammarToCategoryAPI,
  removeGrammarFromCategoryAPI,
  updateGrammarCategoriesAPI,
  deleteGrammarCategoriesAPI,
} from "@/services/apiGrammar";

const GrammarTeacherView = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [systemCategories, setSystemCategories] = useState([]);
  const [userCategories, setUserCategories] = useState([]);
  const [allGrammars, setAllGrammars] = useState([]);
  const [editorState, setEditorState] = useState({
    open: false,
    mode: "create",
    initialTab: "edit",
    grammar: null,
  });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user?.idUser) return;
    try {
      setLoading(true);
      const [usrRes, allRes] = await Promise.allSettled([
        getGrammarCategoriesUserAPI(user.idUser),
        getAllGrammarAPI(),
      ]);
      const catsRaw =
        usrRes.status === "fulfilled"
          ? usrRes.value?.data?.data || usrRes.value?.data || []
          : [];
      const cats = Array.isArray(catsRaw) ? catsRaw : [];
      setSystemCategories(cats.filter((c) => c.idUser === null));
      setUserCategories(cats.filter((c) => c.idUser !== null));

      const all =
        allRes.status === "fulfilled"
          ? allRes.value?.data?.data || allRes.value?.data || []
          : [];
      setAllGrammars(Array.isArray(all) ? all : []);
    } catch {
      message.error("Không thể tải dữ liệu ngữ pháp");
    } finally {
      setLoading(false);
    }
  }, [user?.idUser]);

  useEffect(() => {
    load();
  }, [load]);

  const mappedCategories = useMemo(() => {
    const mapOne = (c, isSystem) => ({
      id: c.idGrammarCategory,
      name: c.name,
      description: c.description || "",
      count: resolveGrammarCategoryCount(c),
      isSystem,
      ownerName: c.user?.nameUser,
    });
    return [
      ...systemCategories.map((c) => mapOne(c, true)),
      ...userCategories.map((c) => mapOne(c, false)),
    ];
  }, [systemCategories, userCategories]);

  const mappedGrammars = useMemo(
    () =>
      allGrammars.map((g) => {
        const examples = normalizeExamples(g.examples);
        const commonMistakes = normalizeCommonMistakes(g.commonMistakes);
        const categories = Array.isArray(g.categories)
          ? g.categories
              .map((rel) => rel?.idGrammarCategory || rel?.category?.idGrammarCategory)
              .filter(Boolean)
          : [];
        return {
          id: g.idGrammar,
          title: g.title,
          explanation: g.explanation || "",
          description: g.explanation || "",
          level: g.level || "Mid",
          examples,
          commonMistakes,
          examplesCount: examples.length,
          mistakesCount: commonMistakes.length,
          categories,
          exerciseCount: g._count?.exercises ?? 0,
        };
      }),
    [allGrammars]
  );

  const syncGrammarCategories = async (idGrammar, prevIds, nextIds) => {
    const toAdd = nextIds.filter((id) => !prevIds.includes(id));
    const toRemove = prevIds.filter((id) => !nextIds.includes(id));
    if (toAdd.length === 0 && toRemove.length === 0) return;
    await Promise.allSettled([
      ...toAdd.map((cid) => addGrammarToCategoryAPI(cid, idGrammar, user.idUser)),
      ...toRemove.map((cid) =>
        removeGrammarFromCategoryAPI(cid, idGrammar, user.idUser)
      ),
    ]);
  };

  const handleSubmitEditor = async (payload) => {
    if (!user?.idUser) return;
    try {
      setBusy(true);
      const body = {
        title: payload.title,
        explanation: payload.explanation,
        level: payload.level,
        examples: payload.examples,
        commonMistakes: payload.commonMistakes,
      };

      if (editorState.mode === "edit" && payload.id) {
        await updateGrammarAPI(body, payload.id, user.idUser);
        const prevIds = editorState.grammar?.categories || [];
        await syncGrammarCategories(payload.id, prevIds, payload.categories || []);
        message.success("Đã cập nhật bài học ngữ pháp!");
      } else {
        const res = await createGrammarWithoutCategoryAPI(body, user.idUser);
        const created = res?.data?.data || res?.data || res;
        const createdId = created?.idGrammar;
        if (createdId && Array.isArray(payload.categories) && payload.categories.length > 0) {
          await syncGrammarCategories(createdId, [], payload.categories);
        }
        message.success("Đã tạo bài học ngữ pháp mới!");
      }

      setEditorState({ open: false, mode: "create", initialTab: "edit", grammar: null });
      await load();
    } catch {
      message.error(
        editorState.mode === "edit"
          ? "Không thể cập nhật bài học ngữ pháp"
          : "Không thể tạo bài học ngữ pháp"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGrammar = async (g) => {
    try {
      setBusy(true);
      await deleteGrammarAPI(g.id, user.idUser);
      message.success("Đã xóa bài học ngữ pháp");
      setAllGrammars((prev) => prev.filter((x) => x.idGrammar !== g.id));
    } catch {
      message.error("Không thể xóa bài học ngữ pháp");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCategory = async (c) => {
    try {
      setBusy(true);
      await createGrammarCategoriesAPI({
        idUser: user.idUser,
        name: c.name,
        description: c.description || undefined,
      });
      message.success("Đã tạo danh mục ngữ pháp mới!");
      await load();
    } catch {
      message.error("Không thể tạo danh mục ngữ pháp");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCategory = async (c) => {
    try {
      setBusy(true);
      await updateGrammarCategoriesAPI(
        { name: c.name, description: c.description },
        c.id,
        user.idUser
      );
      message.success("Đã cập nhật danh mục ngữ pháp");
      await load();
    } catch {
      message.error("Không thể cập nhật danh mục");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCategory = async (c) => {
    try {
      setBusy(true);
      await deleteGrammarCategoriesAPI(c.id, user.idUser);
      message.success("Đã xóa danh mục ngữ pháp");
      setSystemCategories((p) => p.filter((x) => x.idGrammarCategory !== c.id));
      setUserCategories((p) => p.filter((x) => x.idGrammarCategory !== c.id));
    } catch {
      message.error("Không thể xóa danh mục");
    } finally {
      setBusy(false);
    }
  };

  const handleAssignGrammar = async (g, nextCategoryIds) => {
    try {
      setBusy(true);
      await syncGrammarCategories(g.id, g.categories || [], nextCategoryIds);
      message.success("Đã cập nhật phân nhóm danh mục");
      await load();
    } catch {
      message.error("Không thể cập nhật phân nhóm");
    } finally {
      setBusy(false);
    }
  };

  const handleExercisesChanged = useCallback((idGrammar, count) => {
    setAllGrammars((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        if (item.idGrammar !== idGrammar) return item;
        if ((item._count?.exercises ?? 0) === count) return item;
        changed = true;
        return { ...item, _count: { ...(item._count || {}), exercises: count } };
      });
      return changed ? next : prev;
    });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafc]">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <>
      <div className={busy ? "pointer-events-none opacity-75 transition-opacity" : ""}>
        <IELTSGrammarManagement
          externalCategories={mappedCategories}
          externalGrammars={mappedGrammars}
          onPreviewGrammar={(g) => navigate(`/teacher/grammar/${g.id}`)}
          onManageExercises={(g) =>
            setEditorState({
              open: true,
              mode: "edit",
              initialTab: "exercises",
              grammar: g,
            })
          }
          onEditGrammar={(g) =>
            setEditorState({
              open: true,
              mode: "edit",
              initialTab: "edit",
              grammar: g,
            })
          }
          onDeleteGrammar={handleDeleteGrammar}
          onCreateCategory={handleCreateCategory}
          onSaveCategory={handleSaveCategory}
          onDeleteCategory={handleDeleteCategory}
          onAssignGrammar={handleAssignGrammar}
          onCreateNew={() =>
            setEditorState({
              open: true,
              mode: "create",
              initialTab: "edit",
              grammar: null,
            })
          }
        />
      </div>

      <GrammarLessonEditorModal
        open={editorState.open}
        mode={editorState.mode}
        initialTab={editorState.initialTab}
        initialGrammar={editorState.grammar}
        categories={mappedCategories}
        busy={busy}
        onClose={() =>
          setEditorState({
            open: false,
            mode: "create",
            initialTab: "edit",
            grammar: null,
          })
        }
        onSubmit={handleSubmitEditor}
        onExercisesChanged={handleExercisesChanged}
      />
    </>
  );
};

export default GrammarTeacherView;
