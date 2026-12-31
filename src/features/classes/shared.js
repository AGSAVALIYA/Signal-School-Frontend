// Lists that show classes, levels, subjects, activities or who teaches them.
export const INV = ['/sections', '/grades', '/activities', '/assignments', '/syllabus', '/today', '/dashboard'];

// The class a new one of this level is most like: one of the same level, else of the nearest lower one, else of the nearest higher.
// `classes`: [{ gradeId, … }], `grades`: the levels in their order.
export function nearestClass(gradeId, classes, grades) {
  const place = (id) => grades.findIndex((g) => g.id === id);
  const far = (c) => {
    const higher = place(c.gradeId) - place(gradeId);
    return higher > 0 ? grades.length + higher : -higher;
  };
  return classes.reduce((best, c) => (best && far(best) <= far(c) ? best : c), undefined);
}
