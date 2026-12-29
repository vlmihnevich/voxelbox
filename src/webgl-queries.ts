// The DOM library leaves these return values untyped because they depend
// on the WebGL constant. Narrow only at the site that knows that constant.
export interface GLQueries {
  getParameter(key: GLenum): unknown;
  getShaderParameter(shader: WebGLShader, key: GLenum): unknown;
  getProgramParameter(program: WebGLProgram, key: GLenum): unknown;
}
