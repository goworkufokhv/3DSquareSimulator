'use strict';

var canvas;
var gl;

var NumVertices = 36;

var points = [];
var colors = [];

var rotationAngle = 0;
var scaleFactor = 1.0;

var modelViewMatrixLoc;
var projectionMatrixLoc;

var viewMatrix;
var projectionMatrix;

window.onload = function init() {
  canvas = document.getElementById('gl-canvas');

  gl = WebGLUtils.setupWebGL(canvas);
  if (!gl) {
    alert("WebGL isn't available");
    return;
  }

  colorCube();

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(1.0, 1.0, 1.0, 1.0);

  gl.enable(gl.DEPTH_TEST);

  //
  //  Load shaders and initialize attribute buffers
  //
  var program = initShaders(gl, 'vertex-shader', 'fragment-shader');
  gl.useProgram(program);
  // 색상 버퍼 설정
  var cBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, flatten(colors), gl.STATIC_DRAW);

  var vColor = gl.getAttribLocation(program, 'vColor');
  gl.vertexAttribPointer(vColor, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(vColor);
  // 정점 버퍼 설정
  var vBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, flatten(points), gl.STATIC_DRAW);

  var vPosition = gl.getAttribLocation(program, 'vPosition');
  gl.vertexAttribPointer(vPosition, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(vPosition);

  // Uniform 변수 위치 가져오기
  modelViewMatrixLoc = gl.getUniformLocation(program, 'modelViewMatrix');

  projectionMatrixLoc = gl.getUniformLocation(program, 'projectionMatrix');

  // 고정 카메라 설정
  var eye = vec3(2.0, 2.0, 3.0);
  var at = vec3(0.0, 0.0, 0.0);
  var up = vec3(0.0, 1.0, 0.0);

  viewMatrix = lookAt(eye, at, up);

  // 직교 투영 설정
  projectionMatrix = ortho(-2.0, 2.0, -1.5, 1.5, 0.1, 10.0);

  // 회전 슬라이더 요소 가져오기
  var rotationSlider = document.getElementById('rotationSlider');

  var rotationValue = document.getElementById('rotationValue');

  // 초기 UI와 회전각 일치
  rotationSlider.value = rotationAngle;
  rotationValue.textContent = rotationAngle + '°';

  // 회전 슬라이더 이벤트 처리
  rotationSlider.addEventListener('input', function () {
    rotationAngle = Number(rotationSlider.value);

    rotationValue.textContent = rotationAngle + '°';

    render();
  });

  // 크기 조절 슬라이더 요소 가져오기
  var scaleSlider = document.getElementById('scaleSlider');

  var scaleValue = document.getElementById('scaleValue');

  // 내부 크기 배율과 초기 UI 표시값을 일치시킴
  scaleSlider.value = scaleFactor * 100;
  scaleValue.textContent = scaleFactor * 100 + '%';

  // 크기 조절 슬라이더 이벤트 처리
  scaleSlider.addEventListener('input', function () {
    // 백분율로 입력받은 값을 실제 크기 변환 배율로 변환
    scaleFactor = Number(scaleSlider.value) / 100;

    // 현재 크기 조절 값을 백분율로 표시
    scaleValue.textContent = scaleSlider.value + '%';

    // 변경된 크기 변환 행렬을 적용하여 정육면체 다시 출력
    render();
  });

  // 초기화 버튼 요소 가져오기
  var resetButton = document.getElementById('resetButton');

  // 초기화 버튼 이벤트 처리
  resetButton.addEventListener('click', function () {
    // 내부 회전각과 크기 배율을 초기 상태로 복원
    rotationAngle = 0;
    scaleFactor = 1.0;

    // 회전 슬라이더 위치 및 회전각 표시 초기화
    rotationSlider.value = 0;
    rotationValue.textContent = '0°';

    // 크기 슬라이더 위치 및 크기 표시 초기화
    scaleSlider.value = 100;
    scaleValue.textContent = '100%';

    // 모든 변환이 초기화된 정육면체 다시 출력
    render();
  });

  // 초기 화면 출력
  render();
};

function colorCube() {
  quad(1, 0, 3, 2);
  quad(2, 3, 7, 6);
  quad(3, 0, 4, 7);
  quad(6, 5, 1, 2);
  quad(4, 5, 6, 7);
  quad(5, 4, 0, 1);
}

function quad(a, b, c, d) {
  var vertices = [
    vec4(-0.5, -0.5, 0.5, 1.0),
    vec4(-0.5, 0.5, 0.5, 1.0),
    vec4(0.5, 0.5, 0.5, 1.0),
    vec4(0.5, -0.5, 0.5, 1.0),
    vec4(-0.5, -0.5, -0.5, 1.0),
    vec4(-0.5, 0.5, -0.5, 1.0),
    vec4(0.5, 0.5, -0.5, 1.0),
    vec4(0.5, -0.5, -0.5, 1.0),
  ];

  var vertexColors = [
    [0.0, 0.0, 0.0, 1.0], // black
    [1.0, 0.0, 0.0, 1.0], // red
    [1.0, 1.0, 0.0, 1.0], // yellow
    [0.0, 1.0, 0.0, 1.0], // green
    [0.0, 0.0, 1.0, 1.0], // blue
    [1.0, 0.0, 1.0, 1.0], // magenta
    [0.0, 1.0, 1.0, 1.0], // cyan
    [1.0, 1.0, 1.0, 1.0], // white
  ];

  // We need to parition the quad into two triangles in order for
  // WebGL to be able to render it.  In this case, we create two
  // triangles from the quad indices

  //vertex color assigned by the index of the vertex

  var indices = [a, b, c, a, c, d];

  for (var i = 0; i < indices.length; ++i) {
    points.push(vertices[indices[i]]);
    //colors.push( vertexColors[indices[i]] );

    // for solid colored faces use
    colors.push(vertexColors[a]);
  }
}

function render() {
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // Y축 회전 행렬 생성
  var rotationMatrix = rotateY(rotationAngle);

  // 정육면체의 형태를 유지하면서 크기를 변경하기 위해
  // X, Y, Z축에 동일한 크기 변환 배율 적용
  var scaleMatrix = scalem(scaleFactor, scaleFactor, scaleFactor);

  // 크기 변환과 회전 변환을 하나의 모델 행렬로 결합
  var modelMatrix = mult(rotationMatrix, scaleMatrix);

  // 모델 변환 결과에 고정 카메라의 관측 행렬 적용
  var modelViewMatrix = mult(viewMatrix, modelMatrix);

  // 모델-뷰 행렬을 Shader로 전달
  gl.uniformMatrix4fv(modelViewMatrixLoc, false, flatten(modelViewMatrix));

  // 투영 행렬을 Shader로 전달
  gl.uniformMatrix4fv(projectionMatrixLoc, false, flatten(projectionMatrix));

  // 정육면체 출력
  gl.drawArrays(gl.TRIANGLES, 0, NumVertices);
}
