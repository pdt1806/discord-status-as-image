/* eslint-disable react/no-unescaped-entities */
import {
  Box,
  Button,
  Code,
  Divider,
  Image,
  Loader,
  Menu,
  Table,
  Text,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconChevronDown,
  IconCode,
  IconExternalLink,
  IconLink,
  IconMarkdown,
  IconPhoto,
  IconVector,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { useDISIStore } from "../../../../stores/UseDISIStore";
import { disiAPI, web } from "../../../../utils/const";

type CardActionMenuProps = {
  type: "small" | "large";
  label: string;
  userID: string;
  pngLink: string;
  tail: string;
  imgHeight?: string;
  iframeHeight: string;
  onCopy: (text: string) => void;
};

const CardActionMenu = ({
  type,
  label,
  userID,
  pngLink,
  tail,
  imgHeight,
  iframeHeight,
  onCopy,
}: CardActionMenuProps) => {
  const svgLink = `${disiAPI}/${type}card_svg/${userID}?${tail}`;
  const livePath = `/${type}card?id=${userID}${tail}`;
  const imgHeightAttr = imgHeight ? ` height="${imgHeight}"` : "";

  const formatSubmenus = [
    {
      format: "PNG",
      url: pngLink,
      icon: <IconPhoto size={16} />,
    },
    {
      format: "SVG",
      url: svgLink,
      icon: <IconVector size={16} />,
    },
  ];

  return (
    <Menu width={220} position="bottom-start">
      <Menu.Target>
        <Button
          variant="default"
          w="fit-content"
          rightSection={<IconChevronDown size={16} />}
          mt="md"
        >
          {label}
        </Button>
      </Menu.Target>

      <Menu.Dropdown>
        <Menu.Label>Static image</Menu.Label>
        {formatSubmenus.map(({ format, url, icon }) => (
          <Menu.Sub key={format}>
            <Menu.Sub.Target>
              <Menu.Sub.Item leftSection={icon}>
                {`Copy ${format}`}
              </Menu.Sub.Item>
            </Menu.Sub.Target>
            <Menu.Sub.Dropdown>
              <Menu.Item
                leftSection={<IconLink size={16} />}
                onClick={() => onCopy(url)}
              >
                Image URL
              </Menu.Item>
              <Menu.Item
                leftSection={<IconCode size={16} />}
                onClick={() =>
                  onCopy(
                    `<a href="https://discord.com/users/${userID}" target="_blank"><img width="300px"${imgHeightAttr} src="${url}"></img></a>`,
                  )
                }
              >
                Anchor tag (HTML)
              </Menu.Item>
              <Menu.Item
                leftSection={<IconMarkdown size={16} />}
                onClick={() =>
                  onCopy(
                    `[![My Discord](${url})](https://discord.com/users/${userID})`,
                  )
                }
              >
                Markdown
              </Menu.Item>
            </Menu.Sub.Dropdown>
          </Menu.Sub>
        ))}

        <Menu.Divider />
        <Menu.Label>Live card</Menu.Label>
        <Menu.Item
          leftSection={<IconCode size={16} />}
          onClick={() =>
            onCopy(
              `<iframe src="${web}${livePath}" name="disi-${type}-card" height="${iframeHeight}" width="300px"></iframe>`,
            )
          }
        >
          Copy iframe
        </Menu.Item>
        <Menu.Item
          color="blue"
          leftSection={<IconExternalLink size={16} />}
          onClick={() => window.open(livePath, "_blank")}
        >
          View live card
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
};

const MainContentColumn3 = () => {
  const smallCardLink = useDISIStore((state) => state.smallCardLink);
  const largeCardLink = useDISIStore((state) => state.largeCardLink);
  const smallTail = useDISIStore((state) => state.smallTail);
  const largeTail = useDISIStore((state) => state.largeTail);
  const userID = useDISIStore((state) => state.userID);
  const wantLargeCard = useDISIStore((state) => state.wantLargeCard);
  const customBannerMode = useDISIStore((state) => state.customBannerMode);

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
    notifications.show({
      title: "Copied!",
      message: "Copied to clipboard",
      color: "teal",
      icon: null,
      autoClose: 2000,
    });
  };

  const [smallCardLoading, setSmallCardLoading] = useState(true);
  const [largeCardLoading, setLargeCardLoading] = useState(true);

  useEffect(() => {
    const smallCardElement = document.getElementById("small-card-image");
    setSmallCardLoading(true);
    smallCardElement?.setAttribute("style", "display: none");

    setTimeout(() => {
      if (smallCardElement?.getAttribute("style") === "display: none") {
        notifications.show({
          title: "Error!",
          message: "Small card couldn't load. Please try again.",
          color: "red",
          icon: null,
          autoClose: 5000,
        });
      }
    }, 5000);
  }, [smallCardLink]);

  useEffect(() => {
    const largeCardElement = document.getElementById("large-card-image");
    setLargeCardLoading(true);
    largeCardElement?.setAttribute("style", "display: none");
    setTimeout(() => {
      if (largeCardElement?.getAttribute("style") === "display: none") {
        notifications.show({
          title: "Error!",
          message: "Large card couldn't load. Please try again.",
          color: "red",
          icon: null,
          autoClose: 5000,
        });
      }
    }, 5000);
  }, [largeCardLink]);

  return (
    <Table.Td style={{ verticalAlign: "top" }}>
      {smallCardLink !== "" ? (
        <Box
          display="flex"
          style={{ flexDirection: "column", alignItems: "start" }}
          h="100%"
          mt="xl"
        >
          <Box display="flex" style={{ flexDirection: "column" }} mb="lg">
            <Title order={4} mb="md">
              Small card
            </Title>
            {smallCardLoading && <Loader color="white" size="lg" my="md" />}
            <a
              href={`https://discord.com/users/${userID}`}
              target="_blank"
              rel="noreferrer"
            >
              <Image
                id="small-card-image"
                src={smallCardLink}
                mb="md"
                onLoad={() => {
                  setSmallCardLoading(false);
                  document
                    .getElementById("small-card-image")
                    ?.setAttribute("style", "display: block");
                }}
                style={{ display: "none" }}
              />
            </a>
            <Text size="sm" fw="bold" mt="md">
              Choose what to do with Small card
            </Text>
            <CardActionMenu
              type="small"
              label="Use Small card"
              userID={userID}
              pngLink={smallCardLink}
              tail={smallTail}
              imgHeight="100px"
              iframeHeight="100px"
              onCopy={copyText}
            />
          </Box>
          {wantLargeCard && largeCardLink && (
            <Box display="flex" style={{ flexDirection: "column" }}>
              <Divider mb="xl" mt="lg" />
              <Title order={4} mb="md">
                Large card
              </Title>
              {customBannerMode === "upload" &&
                largeCardLink.includes("bannerID=") && (
                  <>
                    <Text>
                      Banner ID:{" "}
                      <Code color="purple">
                        {largeCardLink.substring(
                          largeCardLink.indexOf("bannerID=") + 9,
                          largeCardLink.indexOf("bannerID=") + 24,
                        )}
                      </Code>
                    </Text>
                    <Text mb="md" style={{ fontSize: "15px" }}>
                      Save this ID somewhere for later use.
                    </Text>
                  </>
                )}
              {largeCardLoading && <Loader color="white" size="lg" my="md" />}
              <a
                href={`https://discord.com/users/${userID}`}
                target="_blank"
                rel="noreferrer"
              >
                <Image
                  id="large-card-image"
                  src={largeCardLink}
                  mb="md"
                  onLoad={() => {
                    setLargeCardLoading(false);
                    document
                      .getElementById("large-card-image")
                      ?.setAttribute("style", "display: block");
                  }}
                  style={{ display: "none" }}
                />
              </a>
              <Text size="sm" fw="bold" mt="md">
                Choose what to do with Large card
              </Text>
              <CardActionMenu
                type="large"
                label="Use Large card"
                userID={userID}
                pngLink={largeCardLink}
                tail={largeTail}
                iframeHeight="219.7px"
                onCopy={copyText}
              />
              <Text mt="sm" style={{ fontSize: "15px" }}>
                The size of the iframe is pre-determined to be 300.0 x 219.7
                (px). You probably will need to change it to fit your needs.
              </Text>
            </Box>
          )}
          {/* <Text mt="sm" style={{ fontSize: "15px" }}>
            The first time you generate the cards, it may take a while for the
            image to load due to initialization. After that, it should load
            instantly!
          </Text> */}
        </Box>
      ) : (
        <Box mt="xl">
          <Text>
            Complete the previous steps correctly and your cards will show here!
          </Text>
          <Text>It may take a while for the images to load.</Text>
        </Box>
      )}
    </Table.Td>
  );
};

export default MainContentColumn3;
