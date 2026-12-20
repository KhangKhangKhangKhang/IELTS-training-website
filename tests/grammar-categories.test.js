import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveGrammarCategoryCount,
  buildGrammarCategoryList,
} from "../src/lib/grammarCategories.js";

test("resolveGrammarCategoryCount reads _count.grammars before grammars array", () => {
  assert.equal(resolveGrammarCategoryCount({ _count: { grammars: 7 } }), 7);
  assert.equal(resolveGrammarCategoryCount({ grammars: [{ id: 1 }, { id: 2 }] }), 2);
  assert.equal(resolveGrammarCategoryCount({ _count: { grammars: 5 }, grammars: [] }), 5);
  assert.equal(resolveGrammarCategoryCount(null), 0);
});

test("buildGrammarCategoryList preserves system lesson counts and merges completedCount when userCategories includes system categories", () => {
  const systemCategories = [
    {
      idGrammarCategory: "cat-1",
      name: "Tenses",
      grammars: [{ idGrammar: "g1" }, { idGrammar: "g2" }, { idGrammar: "g3" }],
    },
    {
      idGrammarCategory: "cat-2",
      name: "Modals",
      grammars: [{ idGrammar: "g4" }],
    },
  ];
  const userCategories = [
    {
      idGrammarCategory: "cat-1",
      name: "Tenses",
      idUser: null,
      _count: { grammars: 3 },
      completedCount: 2,
    },
    {
      // Edge case: backend omits both _count and grammars on duplicate system row
      idGrammarCategory: "cat-2",
      name: "Modals",
      idUser: null,
    },
    {
      idGrammarCategory: "cat-user",
      name: "My Notes",
      idUser: "u1",
      _count: { grammars: 4 },
      completedCount: 1,
    },
  ];

  const list = buildGrammarCategoryList(systemCategories, userCategories);
  assert.equal(list.length, 3);
  assert.deepEqual(
    list.map(({ id, count, done, system }) => ({ id, count, done, system })),
    [
      { id: "cat-1", count: 3, done: 2, system: true },
      { id: "cat-2", count: 1, done: 0, system: true },
      { id: "cat-user", count: 4, done: 1, system: false },
    ],
  );
});
