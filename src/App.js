import React, { useState } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  LogarithmicScale
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  LogarithmicScale
);

const InterpolationLab = () => {
  const [a, setA] = useState(0);
  const [b, setB] = useState(1);
  const [n, setN] = useState(10);
  const [m, setM] = useState(10000);
  const [results, setResults] = useState(null);
  const [activeTab, setActiveTab] = useState('lagrange');

  const f = (x) => Math.atan(2 + Math.pow(3, x));

  const chebyshevNodes = (n, a, b) => {
    const nodes = [];
    for (let i = 0; i < n; i++) {
      const t = Math.cos(((2 * i + 1) * Math.PI) / (2 * n));
      const x = ((b - a) * t + (b + a)) / 2;
      nodes.push(x);
    }
    return nodes.sort((x, y) => x - y);
  };

  const lagrangeInterpolation = (nodes, values, x) => {
    let result = 0;
    const n = nodes.length;

    for (let i = 0; i < n; i++) {
      let term = values[i];
      for (let j = 0; j < n; j++) {
        if (i !== j) {
          term *= (x - nodes[j]) / (nodes[i] - nodes[j]);
        }
      }
      result += term;
    }
    return result;
  };

  const dividedDifferences = (nodes, values) => {
    const n = nodes.length;
    const table = Array(n).fill(0).map(() => Array(n).fill(0));

    for (let i = 0; i < n; i++) {
      table[i][0] = values[i];
    }

    for (let j = 1; j < n; j++) {
      for (let i = 0; i < n - j; i++) {
        table[i][j] = (table[i + 1][j - 1] - table[i][j - 1]) / (nodes[i + j] - nodes[i]);
      }
    }

    return table;
  };

  const newtonInterpolation = (nodes, divDiff, x) => {
    let result = divDiff[0][0];
    let product = 1;

    for (let i = 1; i < nodes.length; i++) {
      product *= (x - nodes[i - 1]);
      result += divDiff[0][i] * product;
    }

    return result;
  };

  const finiteDifferences = (values) => {
    const n = values.length;
    const table = Array(n).fill(0).map(() => Array(n).fill(0));

    for (let i = 0; i < n; i++) {
      table[i][0] = values[i];
    }

    for (let j = 1; j < n; j++) {
      for (let i = 0; i < n - j; i++) {
        table[i][j] = table[i + 1][j - 1] - table[i][j - 1];
      }
    }

    return table;
  };

  const newtonForward = (x0, h, finDiff, t) => {
    let result = finDiff[0][0];
    let factorial = 1;
    let tProduct = 1;

    for (let i = 1; i < finDiff[0].length; i++) {
      tProduct *= (t - (i - 1));
      factorial *= i;
      result += (finDiff[0][i] * tProduct) / factorial;
    }

    return result;
  };

  const newtonBackward = (xn, h, finDiff, t) => {
    const n = finDiff.length;
    let result = finDiff[n - 1][0];
    let factorial = 1;
    let tProduct = 1;

    for (let j = 1; j < n; j++) {
      tProduct *= (t + (j - 1));
      factorial *= j;
      result += (finDiff[n - 1 - j][j] * tProduct) / factorial;
    }

    return result;
  };

  const solve = () => {
    const chebyNodes = chebyshevNodes(n, a, b);
    const chebyValues = chebyNodes.map(x => f(x));

    const testPoints = [];
    for (let i = 0; i <= 100; i++) {
      const x = a + (b - a) * i / 100;
      const exact = f(x);
      const interpolated = lagrangeInterpolation(chebyNodes, chebyValues, x);
      const error = Math.abs(exact - interpolated);
      testPoints.push({ x, exact, interpolated, error });
    }

    const maxError1 = Math.max(...testPoints.map(p => p.error));

    const randomNodes = [];
    for (let i = 0; i < n; i++) {
      randomNodes.push(a + Math.random() * (b - a));
    }
    randomNodes.sort((x, y) => x - y);
    const randomValues = randomNodes.map(x => f(x));
    const divDiff = dividedDifferences(randomNodes, randomValues);

    const controlPoints = [];
    let sumError2 = 0;
    for (let i = 0; i < m; i++) {
      const x = a + Math.random() * (b - a);
      const exact = f(x);
      const interpolated = newtonInterpolation(randomNodes, divDiff, x);
      const error = Math.abs(exact - interpolated);
      sumError2 += error;
      if (i < 100) {
        controlPoints.push({ x, exact, interpolated, error });
      }
    }
    const avgError2 = sumError2 / m;

    const uniformNodes = [];
    const h = (b - a) / (n - 1);
    for (let i = 0; i < n; i++) {
      uniformNodes.push(a + i * h);
    }
    const uniformValues = uniformNodes.map(x => f(x));
    const finDiff = finiteDifferences(uniformValues);

    const uniformPoints = [];
    let sumError3Forward = 0;
    let sumError3Backward = 0;

    for (let i = 0; i <= 100; i++) {
      const x = a + (b - a) * i / 100;
      const exact = f(x);

      const t_forward = (x - uniformNodes[0]) / h;
      const interpolatedForward = newtonForward(uniformNodes[0], h, finDiff, t_forward);
      const errorForward = Math.abs(exact - interpolatedForward);

      const t_backward = (x - uniformNodes[n - 1]) / h;
      const interpolatedBackward = newtonBackward(uniformNodes[n - 1], h, finDiff, t_backward);
      const errorBackward = Math.abs(exact - interpolatedBackward);

      uniformPoints.push({
        x,
        exact,
        interpolatedForward,
        interpolatedBackward,
        errorForward,
        errorBackward
      });

      sumError3Forward += errorForward;
      sumError3Backward += errorBackward;
    }

    const avgError3Forward = sumError3Forward / 101;
    const avgError3Backward = sumError3Backward / 101;

    setResults({
      task1: {
        nodes: chebyNodes,
        values: chebyValues,
        points: testPoints,
        maxError: maxError1
      },
      task2: {
        nodes: randomNodes,
        values: randomValues,
        divDiff,
        points: controlPoints,
        avgError: avgError2
      },
      task3: {
        nodes: uniformNodes,
        values: uniformValues,
        finDiff,
        points: uniformPoints,
        h,
        avgErrorForward: avgError3Forward,
        avgErrorBackward: avgError3Backward
      }
    });
  };

  const createChartData = (exact, interp, nodes, values, title) => {
    return {
      labels: exact.map(p => p.x.toFixed(3)),
      datasets: [
        {
          label: 'f(x) — точна функція',
          data: exact.map(p => p.exact),
          borderColor: '#7c3aed',
          backgroundColor: 'rgba(124, 58, 237, 0.1)',
          tension: 0.1,
          pointRadius: 0,
        },
        {
          label: title,
          data: interp.map(p => p.interpolated),
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          tension: 0.1,
          pointRadius: 0,
        },
        {
          label: 'Вузли',
          data: nodes.map((x, i) => ({ x, y: values[i] })),
          type: 'scatter',
          pointBackgroundColor: '#ef4444',
          pointRadius: 5,
          showLine: false,
        }
      ]
    };
  };

  const errorChartData = (points, titleForward, titleBackward) => {
    return {
      labels: points.map(p => p.x.toFixed(3)),
      datasets: [
        {
          label: titleForward,
          data: points.map(p => p.errorForward),
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245, 158, 11, 0.2)',
          tension: 0.2,
        },
        {
          label: titleBackward,
          data: points.map(p => p.errorBackward),
          borderColor: '#dc2626',
          backgroundColor: 'rgba(220, 38, 38, 0.2)',
          tension: 0.2,
        }
      ]
    };
  };

  const chartOptions = (title) => ({
    responsive: true,
    plugins: {
      legend: { position: 'top' },
      title: { display: true, text: title, font: { size: 16 } }
    },
    scales: {
      x: { title: { display: true, text: 'x' } },
      y: { title: { display: true, text: 'y' } }
    }
  });

  const errorChartOptions = {
    responsive: true,
    plugins: {
      legend: { position: 'top' },
      title: { display: true, text: 'Похибка інтерполяції', font: { size: 16 } }
    },
    scales: {
      y: { type: 'logarithmic', title: { display: true, text: 'Похибка (лог. шкала)' } },
      x: { title: { display: true, text: 'x' } }
    }
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px', background: 'linear-gradient(to bottom right, #faf5ff, #fce7f3)' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '30px', fontWeight: 'bold', color: '#581cอุ7', marginBottom: '8px' }}>
          Інтерполяція функцій
        </h1>
        <p style={{ fontSize: '14px', color: '#9ca3af', marginTop: '4px' }}>f(x) = arctg(2 + 3^x)</p>
      </div>

      <div style={{ background: 'white', borderRadius: '8px', padding: '24px', marginBottom: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#7c3aed', marginBottom: '16px' }}>Параметри</h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>
              Початок проміжку (a):
            </label>
            <input type="number" step="0.1" value={a} onChange={(e) => setA(parseFloat(e.target.value))}
              style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>
              Кінець проміжку (b):
            </label>
            <input type="number" step="0.1" value={b} onChange={(e) => setB(parseFloat(e.target.value))}
              style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>
              Кількість вузлів (n):
            </label>
            <input type="number" min="3" max="20" value={n} onChange={(e) => setN(parseInt(e.target.value))}
              style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>
              Контрольних точок (m):
            </label>
            <input type="number" min="100" max="50000" value={m} onChange={(e) => setM(parseInt(e.target.value))}
              style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px' }} />
          </div>
        </div>

        <button onClick={solve}
          style={{
            marginTop: '24px', width: '100%', background: '#7c3aed', color: 'white', fontWeight: '600',
            padding: '12px 24px', borderRadius: '8px', border: 'none', cursor: 'pointer',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}>
          Виконати інтерполяцію
        </button>
      </div>

      {results && (
        <div style={{ marginTop: '24px' }}>
          <div style={{ background: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
            <div style={{ display: 'flex', borderBottom: '1px solid #e5e7eb' }}>
              <button onClick={() => setActiveTab('lagrange')} style={{
                flex: 1, padding: '12px 24px', fontWeight: '600', border: 'none', cursor: 'pointer',
                background: activeTab === 'lagrange' ? '#7c3aed' : '#f3f4f6',
                color: activeTab === 'lagrange' ? 'white' : '#374151'
              }}>Завдання 1: Лагранж</button>
              <button onClick={() => setActiveTab('newton')} style={{
                flex: 1, padding: '12px 24px', fontWeight: '600', border: 'none', cursor: 'pointer',
                background: activeTab === 'newton' ? '#7c3aed' : '#f3f4f6',
                color: activeTab === 'newton' ? 'white' : '#374151'
              }}>Завдання 2: Ньютон</button>
              <button onClick={() => setActiveTab('uniform')} style={{
                flex: 1, padding: '12px 24px', fontWeight: '600', border: 'none', cursor: 'pointer',
                background: activeTab === 'uniform' ? '#7c3aed' : '#f3f4f6',
                color: activeTab === 'uniform' ? 'white' : '#374151'
              }}>Завдання 3: Рівновіддалені</button>
            </div>

            <div style={{ padding: '24px' }}>
              {/* Завдання 1 */}
              {activeTab === 'lagrange' && (
                <div>
                  <div style={{ marginBottom: '16px' }}>
                    <Line
                      data={createChartData(
                        results.task1.points,
                        results.task1.points,
                        results.task1.nodes,
                        results.task1.values,
                        'Лагранж (вузли Чебишова)'
                      )}
                      options={chartOptions('Лагранж: Функція vs Інтерполяція')}
                    />
                  </div>

                  <div style={{ marginBottom: '24px' }}>
                    <Line
                      data={{
                        labels: results.task1.points.map(p => p.x.toFixed(3)),
                        datasets: [{
                          label: 'Похибка |f(x) - L(x)|',
                          data: results.task1.points.map(p => p.error),
                          borderColor: '#dc2626',
                          backgroundColor: 'rgba(220, 38, 38, 0.2)',
                          tension: 0.2,
                        }]
                      }}
                      options={errorChartOptions}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'newton' && (
                <div>
                  <div style={{ marginBottom: '16px' }}>
                    <Line
                      data={createChartData(
                        results.task1.points,
                        results.task1.points.map(p => ({
                          ...p,
                          interpolated: newtonInterpolation(results.task2.nodes, results.task2.divDiff, p.x)
                        })),
                        results.task2.nodes,
                        results.task2.values,
                        'Ньютон (випадкові вузли)'
                      )}
                      options={chartOptions('Ньютон: Функція vs Інтерполяція')}
                    />
                  </div>

                  <div style={{ marginBottom: '24px' }}>
                    <Line
                      data={{
                        labels: results.task1.points.map(p => p.x.toFixed(3)),
                        datasets: [{
                          label: 'Похибка |f(x) - N(x)|',
                          data: results.task1.points.map(p => Math.abs(p.exact - newtonInterpolation(results.task2.nodes, results.task2.divDiff, p.x))),
                          borderColor: '#16a34a',
                          backgroundColor: 'rgba(22, 163, 74, 0.2)',
                          tension: 0.2,
                        }]
                      }}
                      options={errorChartOptions}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'uniform' && (
                <div>
                  <div style={{ marginBottom: '16px' }}>
                    <Line
                      data={{
                        labels: results.task3.points.map(p => p.x.toFixed(3)),
                        datasets: [
                          { label: 'f(x)', data: results.task3.points.map(p => p.exact), borderColor: '#7c3aed', tension: 0.1, pointRadius: 0 },
                          { label: 'Ньютон вперед', data: results.task3.points.map(p => p.interpolatedForward), borderColor: '#10b981', tension: 0.1, pointRadius: 0 },
                          { label: 'Ньютон назад', data: results.task3.points.map(p => p.interpolatedBackward), borderColor: '#f59e0b', tension: 0.1, pointRadius: 0 },
                          { label: 'Вузли', data: results.task3.nodes.map((x, i) => ({ x, y: results.task3.values[i] })), type: 'scatter', pointBackgroundColor: '#ef4444', pointRadius: 5, showLine: false }
                        ]
                      }}
                      options={chartOptions('Ньютон: вперед vs назад')}
                    />
                  </div>
                  <div>
                  </div>
                  <div>
                    <Line
                      data={errorChartData(results.task3.points, 'Похибка вперед', 'Похибка назад')}
                      options={errorChartOptions}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div style={{ background: '#eff6ff', borderRadius: '8px', padding: '24px', marginTop: '24px', border: '1px solid #bfdbfe' }}>
            <h3 style={{ fontWeight: '600', color: '#1e40af', marginBottom: '16px' }}>Порівняльний аналіз</h3>
            <div style={{ fontSize: '14px', color: '#1e3a8a' }}>
              <div style={{ background: 'white', padding: '12px', borderRadius: '8px', marginBottom: '8px' }}>
                <p style={{ fontWeight: '600' }}>Завдання 1 (Лагранж + Чебишов):</p>
                <p>Максимальна похибка: {results.task1.maxError.toExponential(6)}</p>
              </div>
              <div style={{ background: 'white', padding: '12px', borderRadius: '8px', marginBottom: '8px' }}>
                <p style={{ fontWeight: '600' }}>Завдання 2 (Ньютон + випадкові вузли):</p>
                <p>Середня похибка: {results.task2.avgError.toExponential(6)}</p>
              </div>
              <div style={{ background: 'white', padding: '12px', borderRadius: '8px' }}>
                <p style={{ fontWeight: '600' }}>Завдання 3 (Рівновіддалені вузли):</p>
                <p>Похибка вперед: {results.task3.avgErrorForward.toExponential(6)}</p>
                <p>Похибка назад: {results.task3.avgErrorBackward.toExponential(6)}</p>
              </div>
            </div>
          </div>
        </div >
      )
      }
    </div >
  );
};

export default InterpolationLab;