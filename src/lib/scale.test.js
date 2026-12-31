import { test } from "node:test";
import assert from "node:assert/strict";
import { RECIPES } from "../data/recipes.js";
import { ingredientText, instructionText, recipeTimes, parseTimeToMinutes } from "./scale.js";

const x2 = (text, ingredients = []) => instructionText(text, ingredients, 2);

test("doubles amounts in instructions", () => {
  assert.equal(x2("Add ½ tsp salt and 200 ml water. Simmer 12 min."), "Add 1 tsp salt and 400 ml water. Simmer 12 min.");
  assert.equal(x2("Dice 1 large onion, 2 tomatoes; add 1/4 cup oil"), "Dice 2 large onions, 4 tomatoes; add ½ cup oil");
  assert.equal(x2("Juice 12–15 limes (about 180 ml)"), "Juice 24–30 limes (about 360 ml)");
  assert.equal(x2("Joint 1 whole chicken into 8 pieces"), "Joint 2 whole chickens into 16 pieces");
  assert.equal(x2("Whisk 1 tsp each of the cumin and salt"), "Whisk 2 tsp each of the cumin and salt");
});

test("leaves times, temperatures, sizes, and per-item amounts alone", () => {
  for (const text of [
    "Roast at 450°F for 15 minutes, then 1¼–1½ hours.",
    "Simmer 1 to 1.5 hours; cut into 1-inch cubes or 2 cm strips.",
    "Cut each roll into 8 pieces.",
    "Make 3–4 slashes in each fish.",
    "Roll into balls, about 2 tbsp each.",
    "Mix 2 parts paprika to 1 part cayenne.",
    "Use a 9x13 inch dish and a 50/50 blend on January 27.",
  ]) assert.equal(x2(text), text);
  assert.equal(x2("Place {=2 tbsp} filling"), "Place 2 tbsp filling");
});

test("resolves and doubles ingredient refs", () => {
  const ings = [{ amount: 1, unit: null, name: "red onion (sub: shallot)" }, "2-3 cups stock"];
  assert.equal(x2("Cook {0000} in {0001}.", ings), "Cook 2 red onions in 4-6 cups stock.");
  assert.equal(instructionText("Cook {0000} in {0001}.", ings), "Cook 1 red onion in 2-3 cups stock.");
});

test("doubles ingredients but not package sizes", () => {
  assert.equal(ingredientText("1 can (15 oz) pigeon peas", 2), "2 cans (15 oz) pigeon peas");
  assert.equal(ingredientText({ amount: 1, unit: "tsp", name: "thyme, or ½ tsp dried" }, 2), "2 tsp thyme, or 1 tsp dried");
  assert.equal(ingredientText("1 tbsp lemon juice", 2), "2 tbsp lemon juice");
  assert.equal(ingredientText("1 scotch bonnet or habanero pepper", 2), "2 scotch bonnets or habanero peppers");
});

test("every recipe renders cleanly and takes longer when doubled", () => {
  for (const r of RECIPES) {
    for (const s of [...r.steps, ...(r.miseEnPlace || [])]) {
      const text = typeof s === "string" ? s : s.content ?? s.text;
      for (const m of [1, 2]) assert.doesNotMatch(instructionText(text, r.ingredients, m), /[{}]|NaN|undefined/, r.id);
    }
    if (!r.ingredients.length) continue;
    const one = recipeTimes(r, false);
    const two = recipeTimes(r, true);
    const [a, b] = [one, two].map((t) => parseTimeToMinutes(t.total));
    assert.ok(b > a && b < a * 2, `${r.id}: ${one.total} → ${two.total}`);
  }
});

test("hands-on dishes grow more than oven dishes", () => {
  const growth = (id) => {
    const r = RECIPES.find((x) => x.id === id);
    return parseTimeToMinutes(recipeTimes(r, true).total) / parseTimeToMinutes(recipeTimes(r, false).total);
  };
  assert.ok(growth("antarctica") < 1.3);
  assert.ok(growth("sri-lanka") > 1.6);
});
