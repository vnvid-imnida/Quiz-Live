function calculateScore(question, selectedOptionIds) {
  const correctIds = question.answerOptions
    .filter((o) => o.isCorrect)
    .map((o) => o.id)
    .sort();

  const selected = [...selectedOptionIds].sort();

  const isCorrect =
    correctIds.length === selected.length &&
    correctIds.every((id, i) => id === selected[i]);

  return {
    isCorrect,
    pointsEarned: isCorrect ? question.points : 0,
  };
}

module.exports = { calculateScore };
