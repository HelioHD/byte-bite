import { renderToStaticMarkup } from "react-dom/server";
import { RatingMeter, Score } from "./Rating";

const fillsOf = (rating) =>
  [...renderToStaticMarkup(<RatingMeter rating={rating} />).matchAll(/--fill:(\d+)%/g)].map((match) => Number(match[1]));

test("fills always five squares, in proportion to the rating", () => {
  expect(fillsOf(5)).toEqual([100, 100, 100, 100, 100]);
  expect(fillsOf(3.5)).toEqual([100, 100, 100, 50, 0]);
  expect(fillsOf(4.8)).toEqual([100, 100, 100, 100, 80]);
});

test("shows the rating with a decimal comma", () => {
  expect(renderToStaticMarkup(<Score rating={4.8} />)).toContain("4,8");
});
