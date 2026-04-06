"use client";
import React, { useState, useEffect } from "react";
import {
  Button,
  Card,
  Col,
  Form,
  Input,
  Radio,
  Row,
  Spin,
  InputNumber,
  notification,
} from "antd";

type QuizItem = {
  question: string;
  options?: string[];
  correctAnswer: string;
};

type HistoryItem = {
  topic: string;
  score: number;
  total: number;
  date: string;
};

const QuizCreationForm = () => {
  const [api, contextHolder] = notification.useNotification();

  const notify = (title: string, description: string) => {
    api.open({ message: title, description });
  };

  const [loading, setLoading] = useState(false);
  const [quiz, setQuiz] = useState<QuizItem[]>([]);
  const [type, setType] = useState<"mcq" | "open_ended">("mcq");

  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<{ [key: number]: string }>({});
  const [textInputs, setTextInputs] = useState<{ [key: number]: string }>({});
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("quiz-history");
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  const saveHistory = (topic: string) => {
    const item: HistoryItem = {
      topic,
      score,
      total: quiz.length,
      date: new Date().toLocaleString(),
    };
    const updated = [item, ...history];
    setHistory(updated);
    localStorage.setItem("quiz-history", JSON.stringify(updated));
  };

  const onSubmit = async (values: {
    topic: string;
    amount: number;
    type: "mcq" | "open_ended";
  }) => {
    setLoading(true);
    setQuiz([]);
    setAnswers({});
    setTextInputs({});
    setScore(0);
    setCurrent(0);
    setFinished(false);
    setType(values.type);

    try {
      const res = await fetch("/api/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = await res.json();
      setLoading(false);

      if (data.success) {
        setQuiz(JSON.parse(data.result));
        notify("Quiz Ready", "Start answering");
      } else {
        throw new Error();
      }
    } catch {
      setLoading(false);
      notify("Error", "Quiz generation failed");
    }
  };

  const q = quiz[current];

  const checkAnswer = (answer: string) => {
    setAnswers((prev) => ({ ...prev, [current]: answer }));

    if (
      answer.toLowerCase().trim() ===
      q.correctAnswer.toLowerCase().trim()
    ) {
      setScore((s) => s + 1);
    }
  };

  const nextQuestion = () => {
    if (current + 1 < quiz.length) {
      setCurrent((c) => c + 1);
    } else {
      setFinished(true);
      saveHistory("Last Quiz");
    }
  };

  return (
    <Spin spinning={loading}>
      {contextHolder}

      <Card title="Quiz Creation">
        {/* FORM */}
        <Form layout="vertical" onFinish={onSubmit}>
          <Row gutter={16}>
            <Col span={24}>
              <Form.Item
                name="topic"
                rules={[{ required: true, message: "Enter topic" }]}
              >
                <Input placeholder="Topic" />
              </Form.Item>
            </Col>

            <Col span={24}>
              <Form.Item
                name="amount"
                rules={[{ required: true, message: "Enter number" }]}
              >
                <InputNumber min={1} max={10} />
              </Form.Item>
            </Col>

            <Col span={24}>
              <Form.Item
                name="type"
                rules={[{ required: true, message: "Select type" }]}
              >
                <Radio.Group>
                  <Radio.Button value="mcq">MCQ</Radio.Button>
                  <Radio.Button value="open_ended">
                    Fill in the blanks
                  </Radio.Button>
                </Radio.Group>
              </Form.Item>
            </Col>
          </Row>

          <Button type="primary" htmlType="submit">
            Generate Quiz
          </Button>
        </Form>

        {/* QUIZ */}
        {q && !finished && (
          <Card style={{ marginTop: 30 }}>
            <h3>
              Q{current + 1} / {quiz.length}: {q.question}
            </h3>

            {/* MCQ */}
            {type === "mcq" &&
              q.options?.map((opt, i) => (
                <Button
                  key={i}
                  style={{
                    display: "block",
                    marginTop: 8,
                    backgroundColor:
                      answers[current] === opt
                        ? opt === q.correctAnswer
                          ? "#d4edda"
                          : "#f8d7da"
                        : undefined,
                  }}
                  disabled={!!answers[current]}
                  onClick={() => checkAnswer(opt)}
                >
                  {opt}
                </Button>
              ))}

            {/* OPEN ENDED */}
            {type === "open_ended" && !answers[current] && (
              <>
                <Input
                  placeholder="Your answer"
                  value={textInputs[current] || ""}
                  onChange={(e) =>
                    setTextInputs((p) => ({
                      ...p,
                      [current]: e.target.value,
                    }))
                  }
                />
                <Button
                  style={{ marginTop: 8 }}
                  onClick={() =>
                    checkAnswer(textInputs[current] || "")
                  }
                >
                  Check Answer
                </Button>
              </>
            )}

            {answers[current] && (
              <>
                <p style={{ marginTop: 8 }}>
                  {answers[current].toLowerCase().trim() ===
                  q.correctAnswer.toLowerCase().trim()
                    ? "✅ Correct"
                    : `❌ Wrong. Correct answer: ${q.correctAnswer}`}
                </p>
                <Button type="primary" onClick={nextQuestion}>
                  Next
                </Button>
              </>
            )}
          </Card>
        )}

        {/* SCORE */}
        {finished && (
          <Card style={{ marginTop: 30 }}>
            <h2>🎉 Quiz Completed</h2>
            <h3>
              Your Score: {score} / {quiz.length}
            </h3>
          </Card>
        )}

        {/* HISTORY */}
        {history.length > 0 && (
          <Card title="Quiz History" style={{ marginTop: 30 }}>
            {history.map((h, i) => (
              <p key={i}>
                📘 {h.topic} — {h.score}/{h.total} — {h.date}
              </p>
            ))}
          </Card>
        )}
      </Card>
    </Spin>
  );
};

export default QuizCreationForm;
