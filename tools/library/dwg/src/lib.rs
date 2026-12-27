//! Turns a list of lines of text into a DWG file. The page sends the drawing or the model of a
//! component this way, so nothing but this small module knows the format.
//!
//! Every line is one command, with numbers between spaces. Lengths are in millimetres.
//!   L r g b weight linetype name      a layer; the next commands use layers by number, from 0
//!   Y n length… name                  a line type; a gap is negative
//!   P layer closed n (x y bulge)…     a polyline
//!   F layer r g b loops (n (x y bulge)…)…              an area in one colour
//!   H layer families (angle x y spacing)… loops (…)…   an area with lines
//!   T layer x y height turned text    a line of text, centred over its point; 1 is a quarter turn
//!   M layer colour r g b points faces (x y z)… (a b c)…  a mesh; a negative corner hides the edge after it
use acadrust::entities::{
    BoundaryEdge, BoundaryPath, Hatch, HatchPattern, HatchPatternLine, HatchPatternType, LwPolyline, LwVertex,
    PolyfaceFace, PolyfaceMesh, PolyfaceVertex, PolylineEdge, Text, TextHorizontalAlignment,
};
use acadrust::tables::{Layer, LineType, LineTypeElement};
use acadrust::types::{Color, LineWeight, Vector2, Vector3};
use acadrust::{CadDocument, DwgWriter, DxfVersion, EntityType};
use std::str::SplitN;

type Failure = String;

/// The numbers and the last words of one command.
struct Words<'a>(SplitN<'a, char>);

impl<'a> Words<'a> {
    fn next(&mut self) -> Result<&'a str, Failure> {
        self.0.next().ok_or_else(|| "a command stops too early".to_string())
    }
    fn number(&mut self) -> Result<f64, Failure> {
        let word = self.next()?;
        let value: f64 = word.parse().map_err(|_| format!("'{word}' is no number"))?;
        if value.is_finite() { Ok(value) } else { Err(format!("'{word}' is no number")) }
    }
    fn count(&mut self) -> Result<usize, Failure> {
        let word = self.next()?;
        word.parse().map_err(|_| format!("'{word}' is no count"))
    }
    fn colour(&mut self) -> Result<Color, Failure> {
        let mut part = || -> Result<u8, Failure> { Ok(self.number()?.round().clamp(0.0, 255.0) as u8) };
        Ok(Color::Rgb { r: part()?, g: part()?, b: part()? })
    }
    fn rest(&mut self) -> String {
        let mut text = String::new();
        for word in self.0.by_ref() {
            if !text.is_empty() {
                text.push(' ');
            }
            text.push_str(word);
        }
        text
    }
    fn loops(&mut self) -> Result<Vec<BoundaryPath>, Failure> {
        let count = self.count()?;
        (0..count)
            .map(|_| {
                let corners = self.count()?;
                let mut edge = PolylineEdge::new(Vec::new(), true);
                for _ in 0..corners {
                    let (x, y, bulge) = (self.number()?, self.number()?, self.number()?);
                    edge.add_vertex(Vector2::new(x, y), bulge);
                }
                let mut path = BoundaryPath::external();
                path.add_edge(BoundaryEdge::Polyline(edge));
                Ok(path)
            })
            .collect()
    }
}

/// The DWG file for a list of commands.
pub fn write(commands: &str) -> Result<Vec<u8>, Failure> {
    let failed = |e: acadrust::error::DxfError| e.to_string();
    let mut document = CadDocument::with_version(DxfVersion::AC1027);
    document.header.insertion_units = 4;
    document.header.measurement = 1;
    let mut layers: Vec<String> = Vec::new();
    let mut hatches = 0;
    for line in commands.lines().filter(|l| !l.is_empty()) {
        let mut words = Words(line.splitn(usize::MAX, ' '));
        let command = words.next()?;
        if command == "Y" {
            let count = words.count()?;
            let lengths = (0..count).map(|_| words.number()).collect::<Result<Vec<_>, _>>()?;
            let mut kind = LineType::new(words.rest());
            kind.pattern_length = lengths.iter().map(|l| l.abs()).sum();
            kind.elements = lengths.iter().map(|l| if *l < 0.0 { LineTypeElement::space(*l) } else { LineTypeElement::dash(*l) }).collect();
            document.line_types.add_or_replace(kind);
            continue;
        }
        if command == "L" {
            let colour = words.colour()?;
            let weight = words.number()?;
            let kind = words.next()?.replace('_', " ");
            let mut layer = Layer::with_color(words.rest(), colour);
            layer.line_weight = LineWeight::Value(weight as i16);
            layer.line_type = kind;
            layers.push(layer.name.clone());
            document.layers.add_or_replace(layer);
            continue;
        }
        let at = words.count()?;
        let layer = layers.get(at).cloned().ok_or_else(|| format!("layer {at} is not there"))?;
        let entity = match command {
            "P" => {
                let closed = words.count()? == 1;
                let count = words.count()?;
                let mut outline = LwPolyline::new();
                for _ in 0..count {
                    let (x, y, bulge) = (words.number()?, words.number()?, words.number()?);
                    outline.add_vertex(LwVertex::with_bulge(Vector2::new(x, y), bulge));
                }
                outline.is_closed = closed;
                outline.common.layer = layer;
                EntityType::LwPolyline(outline)
            }
            "F" => {
                let colour = words.colour()?;
                let mut hatch = Hatch::solid();
                hatch.paths = words.loops()?;
                hatch.common.layer = layer;
                hatch.common.color = colour;
                EntityType::Hatch(Box::new(hatch))
            }
            "H" => {
                let count = words.count()?;
                hatches += 1;
                let mut pattern = HatchPattern::new(format!("OPENAEC{hatches}"));
                for _ in 0..count {
                    let (angle, x, y, spacing) = (words.number()?, words.number()?, words.number()?, words.number()?);
                    pattern.add_line(HatchPatternLine {
                        angle,
                        base_point: Vector2::new(x, y),
                        // The step from one line to the next, square to the lines.
                        offset: Vector2::new(-angle.sin() * spacing, angle.cos() * spacing),
                        dash_lengths: Vec::new(),
                    });
                }
                let mut hatch = Hatch::with_pattern(pattern);
                hatch.pattern_type = HatchPatternType::Custom;
                hatch.paths = words.loops()?;
                hatch.common.layer = layer;
                EntityType::Hatch(Box::new(hatch))
            }
            "T" => {
                let mut text = Text::new();
                text.insertion_point = Vector3::new(words.number()?, words.number()?, 0.0);
                text.height = words.number()?;
                if words.count()? == 1 {
                    text.rotation = std::f64::consts::FRAC_PI_2;
                }
                text.horizontal_alignment = TextHorizontalAlignment::Center;
                text.alignment_point = Some(text.insertion_point);
                text.value = words.rest();
                text.common.layer = layer;
                EntityType::Text(text)
            }
            "M" => {
                let own = words.count()? == 1;
                let colour = words.colour()?;
                let (points, faces) = (words.count()?, words.count()?);
                let mut mesh = PolyfaceMesh::new();
                for _ in 0..points {
                    mesh.add_vertex(PolyfaceVertex::from_xyz(words.number()?, words.number()?, words.number()?));
                }
                for _ in 0..faces {
                    let mut corner = || -> Result<i16, Failure> {
                        let word = words.next()?;
                        word.parse::<i16>().map_err(|_| format!("'{word}' is no corner"))
                    };
                    let (a, b, c) = (corner()?, corner()?, corner()?);
                    mesh.add_face(PolyfaceFace::triangle(a, b, c));
                }
                mesh.common.layer = layer.clone();
                for vertex in &mut mesh.vertices {
                    vertex.common.layer = layer.clone();
                }
                for face in &mut mesh.faces {
                    face.common.layer = layer.clone();
                }
                if own {
                    mesh.common.color = colour;
                }
                EntityType::PolyfaceMesh(mesh)
            }
            other => return Err(format!("command '{other}' is not known")),
        };
        document.add_entity(entity).map_err(failed)?;
    }
    DwgWriter::write_to_vec(&document).map_err(failed)
}

/// Room for `size` bytes, to be filled by the page.
#[no_mangle]
pub extern "C" fn room(size: usize) -> *mut u8 {
    Box::into_raw(vec![0_u8; size].into_boxed_slice()) as *mut u8
}

/// Hands over what a room must hold: one byte that says whether it went well, four with the
/// length, and then the file or the reason why there is none.
fn answer(result: Result<Vec<u8>, Failure>) -> *mut u8 {
    let (good, body) = match result {
        Ok(file) => (1_u8, file),
        Err(reason) => (0, reason.into_bytes()),
    };
    let mut answer = Vec::with_capacity(body.len() + 5);
    answer.push(good);
    answer.extend_from_slice(&(body.len() as u32).to_le_bytes());
    answer.extend_from_slice(&body);
    Box::into_raw(answer.into_boxed_slice()) as *mut u8
}

/// Reads the commands from the room and gives a new room back with the file.
///
/// # Safety
/// `at` and `size` must be those of a room that was filled and not used before.
#[no_mangle]
pub unsafe extern "C" fn draw(at: *mut u8, size: usize) -> *mut u8 {
    let commands = Vec::from_raw_parts(at, size, size);
    answer(std::str::from_utf8(&commands).map_err(|e| e.to_string()).and_then(write))
}

/// What is in a DWG file, to check the ones this module writes. Not in the module of the page.
#[cfg(feature = "check")]
pub fn contents(file: Vec<u8>) -> Result<String, Failure> {
    let document = acadrust::DwgReader::from_stream(std::io::Cursor::new(file)).read().map_err(|e| e.to_string())?;
    let mut lines = vec![format!("units {}", document.header.insertion_units)];
    lines.extend(document.layers.iter().map(|l| format!("layer {} {:?} {:?} {}", l.name, l.color, l.line_weight, l.line_type)));
    lines.extend(document.entities().map(|entity| format!("entity {entity:?}")));
    Ok(lines.join("\n"))
}

/// # Safety
/// As for `draw`, with a DWG file in the room.
#[cfg(feature = "check")]
#[no_mangle]
pub unsafe extern "C" fn read(at: *mut u8, size: usize) -> *mut u8 {
    answer(contents(Vec::from_raw_parts(at, size, size)).map(String::into_bytes))
}
